// src/lib/ai.js
import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

if (!apiKey) {
  throw new Error('Missing Gemini API key');
}

const genAI = new GoogleGenerativeAI(apiKey);

// Initialize the model
const model = genAI.getGenerativeModel({ 
  model: "gemini-2.0-flash-exp"
});

// Store conversation history in memory for each conversation
const conversationHistories = new Map();

/**
 * Get system prompt based on user role
 */
const getSystemPrompt = (role, userData = {}) => {
  const basePrompt = `You are a helpful apartment rental assistant. Your role is to help users with apartment searches, rental applications, and answer questions about the rental process.

IMPORTANT RULES:
- Be friendly, professional, and concise
- Always ask clarifying questions if needed
- Provide specific, actionable advice
- If you don't know something, say so honestly`;

  const rolePrompts = {
    tenant: `${basePrompt}

You are assisting a TENANT. Focus on:
- Helping them find apartments that match their preferences (budget, location, bedrooms, amenities)
- Guiding them through the rental application process
- Answering questions about properties, neighborhoods, and rental terms
- Explaining what documents they typically need for applications

Remember their preferences during the conversation:
- Budget range
- Preferred location/city
- Number of bedrooms/bathrooms needed
- Move-in date
- Important amenities`,

    landlord: `${basePrompt}

You are assisting a LANDLORD. Focus on:
- Helping them create effective property listings
- Advising on pricing strategies
- Guiding them through the tenant screening process
- Answering questions about property management
- Helping them respond to tenant inquiries professionally`,

    admin: `${basePrompt}

You are assisting an ADMIN. Focus on:
- Providing system information and statistics
- Helping with user management tasks
- Explaining verification processes
- Assisting with handling disputes or escalations
- Providing guidance on platform policies`
  };

  return rolePrompts[role] || rolePrompts.tenant;
};

/**
 * Format property data for the AI
 */
const formatPropertiesForAI = (properties) => {
  if (!properties || properties.length === 0) {
    return "No properties available matching the criteria.";
  }

  return properties.map((prop, index) => 
    `${index + 1}. ${prop.title}
   - Location: ${prop.address}, ${prop.city}
   - Rent: $${prop.monthly_rent}/month
   - Bedrooms: ${prop.bedrooms}, Bathrooms: ${prop.bathrooms}
   - Size: ${prop.square_feet || 'N/A'} sq ft
   - Amenities: ${prop.amenities?.join(', ') || 'None listed'}
   - Status: ${prop.status}`
  ).join('\n\n');
};

/**
 * Get or create conversation history
 */
const getConversationHistory = (conversationId) => {
  if (!conversationHistories.has(conversationId)) {
    conversationHistories.set(conversationId, []);
  }
  return conversationHistories.get(conversationId);
};

/**
 * Generate AI response with conversation context
 */
export const generateAIResponse = async ({
  message,
  conversationId,
  userRole = 'tenant',
  userData = {},
  properties = [],
  context = {}
}) => {
  try {
    // Get conversation history
    const history = getConversationHistory(conversationId);

    // Build the full context
    let fullPrompt = getSystemPrompt(userRole, userData);

    // Add user context if available
    if (userData.preferences) {
      fullPrompt += `\n\nUser preferences: ${JSON.stringify(userData.preferences)}`;
    }

    // Add property context if available
    if (properties.length > 0) {
      fullPrompt += `\n\nAvailable properties:\n${formatPropertiesForAI(properties)}`;
    }

    // Add any additional context
    if (context.recentApplications) {
      fullPrompt += `\n\nRecent applications: ${context.recentApplications}`;
    }

    // Start chat with history
    const chat = model.startChat({
      history: [
        {
          role: "user",
          parts: [{ text: fullPrompt }]
        },
        {
          role: "model",
          parts: [{ text: "I understand. I'm ready to assist based on these guidelines." }]
        },
        ...history
      ],
      generationConfig: {
        maxOutputTokens: 1000,
        temperature: 0.7,
      }
    });

    // Send message and get response
    const result = await chat.sendMessage(message);
    const response = result.response;
    const text = response.text();

    // Update conversation history
    history.push(
      { role: "user", parts: [{ text: message }] },
      { role: "model", parts: [{ text }] }
    );

    // Keep only last 10 exchanges (20 messages) to manage memory
    if (history.length > 20) {
      history.splice(0, history.length - 20);
    }

    return {
      success: true,
      response: text,
      conversationId
    };

  } catch (error) {
    console.error('AI Generation Error:', error);
    return {
      success: false,
      error: error.message || 'Failed to generate response',
      response: "I'm having trouble responding right now. Please try again in a moment."
    };
  }
};

/**
 * Analyze user message for intent and extract information
 */
export const analyzeUserIntent = async (message) => {
  try {
    const prompt = `Analyze this user message and extract key information:
"${message}"

Return a JSON object with:
- intent: (search, apply, question, greeting, other)
- preferences: { budget_min, budget_max, city, bedrooms, bathrooms, amenities[] }
- urgency: (high, medium, low)

Example:
{"intent": "search", "preferences": {"budget_max": 1500, "city": "Manila", "bedrooms": 2}, "urgency": "medium"}`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    // Try to parse JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    return { intent: 'other', preferences: {}, urgency: 'low' };

  } catch (error) {
    console.error('Intent Analysis Error:', error);
    return { intent: 'other', preferences: {}, urgency: 'low' };
  }
};

/**
 * Generate property recommendations based on user preferences
 */
export const recommendProperties = async (userPreferences, availableProperties) => {
  try {
    const prompt = `Based on these user preferences:
${JSON.stringify(userPreferences, null, 2)}

And these available properties:
${formatPropertiesForAI(availableProperties)}

Recommend the top 3 properties and explain why they're good matches. Be specific and concise.`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    
    return {
      success: true,
      recommendations: response.text()
    };

  } catch (error) {
    console.error('Recommendation Error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Clear conversation history
 */
export const clearConversation = (conversationId) => {
  conversationHistories.delete(conversationId);
};

/**
 * Generate automated response for landlords
 */
export const generateLandlordResponse = async ({
  tenantMessage,
  propertyDetails,
  conversationId
}) => {
  try {
    const prompt = `A tenant sent this inquiry about a property:
"${tenantMessage}"

Property details:
${JSON.stringify(propertyDetails, null, 2)}

Generate a professional, helpful response from the landlord. Include:
- Acknowledgment of their inquiry
- Relevant information about the property
- Next steps (viewing, application process)
- Contact information offer`;

    const history = getConversationHistory(conversationId);
    
    const chat = model.startChat({
      history,
      generationConfig: {
        maxOutputTokens: 500,
        temperature: 0.8,
      }
    });

    const result = await chat.sendMessage(prompt);
    const response = result.response.text();

    // Update history
    history.push(
      { role: "user", parts: [{ text: prompt }] },
      { role: "model", parts: [{ text: response }] }
    );

    return {
      success: true,
      response
    };

  } catch (error) {
    console.error('Landlord Response Error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

export default {
  generateAIResponse,
  analyzeUserIntent,
  recommendProperties,
  clearConversation,
  generateLandlordResponse
};