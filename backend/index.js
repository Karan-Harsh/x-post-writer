
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'anthropic/claude-3.5-sonnet';

app.post('/rewrite', async (req, res) => {
  const { text, tone, type } = req.body;
  const requestId = Date.now().toString(36) + Math.random().toString(36).substr(2);

  console.log(`\n🔄 [${requestId}] New rewrite request received`);
  console.log(`📝 Input text length: ${text?.length || 0} characters`);
  console.log(`🎭 Requested tone: ${tone}`);
  console.log(`📱 Content type: ${type}`);

  if (!text || !tone || !type) {
    console.log(`❌ [${requestId}] Validation failed: Missing text, tone, or type`);
    return res.status(400).json({ error: 'Text, tone, and type are required' });
  }

  try {
    const prompt = `You are a professional X (Twitter) content creator. Create a ${type} in a ${tone} tone based on this topic/idea: "${text}"

IMPORTANT RULES:
- Write ONLY the ${type} content, no explanations or additional text
- Keep it engaging and authentic to X's style
- Use appropriate hashtags if relevant
- Make it feel natural and conversational
- ${type === 'post' ? 'Start with a hook and make it shareable' : 'Make it feel like a genuine reply to someone'}
- Maximum 280 characters for the main content
- Be creative and original`;
    
    const requestBody = {
      model: OPENROUTER_MODEL,
      messages: [
        { role: 'system', content: prompt },
        { role: 'user', content: text },
      ],
      max_tokens: 1000,
      temperature: 0.7
    };

    console.log(`🚀 [${requestId}] Sending request to OpenRouter`);
    console.log(`🤖 Model: ${OPENROUTER_MODEL}`);
    console.log(`📤 Request payload:`, JSON.stringify(requestBody, null, 2));
    
    const startTime = Date.now();
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'AI Post Rewriter'
      },
      body: JSON.stringify(requestBody)
    });

    const responseTime = Date.now() - startTime;
    console.log(`⏱️  [${requestId}] Response received in ${responseTime}ms`);

    if (!response.ok) {
      const errorText = await response.text();
      console.log(`❌ [${requestId}] OpenRouter API error: ${response.status} - ${errorText}`);
      throw new Error(`OpenRouter API error: ${response.status}`);
    }

    const data = await response.json();
    const rewrittenText = data.choices[0].message.content;
    
    console.log(`✅ [${requestId}] Successfully rewritten text`);
    console.log(`📊 Response stats:`);
    console.log(`   - Tokens used: ${data.usage?.total_tokens || 'N/A'}`);
    console.log(`   - Prompt tokens: ${data.usage?.prompt_tokens || 'N/A'}`);
    console.log(`   - Completion tokens: ${data.usage?.completion_tokens || 'N/A'}`);
    console.log(`   - Response length: ${rewrittenText.length} characters`);
    console.log(`📝 Rewritten text: "${rewrittenText.substring(0, 100)}${rewrittenText.length > 100 ? '...' : ''}"`);
    
    res.json({ rewritten: rewrittenText });
  } catch (error) {
    console.log(`💥 [${requestId}] Error occurred: ${error.message}`);
    console.error('Error rewriting text:', error);
    res.status(500).json({ error: 'Failed to rewrite text' });
  }
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
