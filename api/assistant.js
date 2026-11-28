import { hostels, campuses } from '../src/data/hostels.js';

const allowedRoles = new Set(['student', 'landlord', 'agent']);
const maxMessages = 12;
const maxMessageLength = 2000;

function sendJson(response, statusCode, data) {
  response.statusCode = statusCode;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(data));
}

async function readJsonBody(request) {
  if (request.body && typeof request.body === 'object') return request.body;
  if (typeof request.body === 'string') return JSON.parse(request.body);

  let raw = '';
  for await (const chunk of request) {
    raw += chunk.toString();
    if (raw.length > 24_000) throw new Error('Request is too large.');
  }
  return JSON.parse(raw || '{}');
}

function extractText(responseData) {
  return (responseData.output || [])
    .filter((item) => item.type === 'message')
    .flatMap((item) => item.content || [])
    .filter((item) => item.type === 'output_text' && typeof item.text === 'string')
    .map((item) => item.text)
    .join('\n')
    .trim();
}

export default async function assistantHandler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return sendJson(response, 405, { error: 'Use POST to ask Hosta AI a question.' });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return sendJson(response, 503, { error: 'Hosta AI is not configured yet. Add OPENAI_API_KEY to the server environment.' });
  }

  let body;
  try {
    body = await readJsonBody(request);
  } catch {
    return sendJson(response, 400, { error: 'The message could not be read. Please try again.' });
  }

  const role = allowedRoles.has(body.role) ? body.role : 'student';
  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > maxMessages) {
    return sendJson(response, 400, { error: 'Send a message with up to 12 conversation messages.' });
  }

  const messages = body.messages.map((message) => {
    const content = typeof message?.content === 'string' ? message.content.trim().slice(0, maxMessageLength) : '';
    return {
      role: message?.role === 'assistant' ? 'assistant' : 'user',
      content,
    };
  }).filter((message) => message.content);

  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return sendJson(response, 400, { error: 'Type a question before sending.' });
  }

  const hostelFacts = hostels.map((hostel) => ({
    name: hostel.name,
    area: hostel.area,
    campus: hostel.campus,
    distance: hostel.distance,
    priceNaira: hostel.price,
    pricePeriod: hostel.period,
    roomType: hostel.type,
    amenities: hostel.amenities,
    availableSpaces: hostel.available,
    verifiedBadgeInDemo: hostel.verified,
  }));

  const instructions = `You are Hosta AI, the helpful guide for the Hosta student hostel marketplace. Answer clearly, warmly, and concisely. The visitor selected the ${role} role. You can explain how to use Hosta's homepage search, campus and price filters, price sorting, saved hostels, account section, and landlord information page. Give students practical comparison and viewing advice; help landlords and agents prepare accurate property descriptions, useful photo sets, and clear responses to students.

The only hostel records available to you are the sample listings below, and they are demo data, not current offers. Never present prices, availability, distances, ratings, or verification badges as confirmed real-world facts. When recommending a record, name it and state its sample status. Do not invent listings, contacts, booking links, current availability, school policies, or security checks. Say when information is not available.

Hosta currently cannot make bookings or payments, create or change accounts, save a listing, upload a photo, or verify an owner/property. Explain the relevant page or next step, but never claim to have carried out those actions. Do not ask for or encourage sharing passwords, payment details, identity documents, or other secrets. For safety, advise users to inspect a property, confirm the full price and terms with its manager, and avoid paying before they are comfortable with the arrangement.

Campuses in this demo: ${campuses.join(', ')}.
Sample hostel records: ${JSON.stringify(hostelFacts)}`;

  try {
    const apiResponse = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-6-luna',
        instructions,
        input: messages,
        max_output_tokens: 450,
        store: false,
      }),
      signal: AbortSignal.timeout(25_000),
    });

    if (!apiResponse.ok) {
      console.error('Hosta AI provider request failed with status', apiResponse.status);
      return sendJson(response, 502, { error: 'Hosta AI could not answer just now. Please try again shortly.' });
    }

    const result = await apiResponse.json();
    const reply = extractText(result);
    if (!reply) return sendJson(response, 502, { error: 'Hosta AI returned an empty answer. Please try again.' });
    return sendJson(response, 200, { reply });
  } catch {
    return sendJson(response, 502, { error: 'Could not reach Hosta AI. Check the server connection and try again.' });
  }
}
