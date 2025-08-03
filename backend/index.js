
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { OpenAI } = require('openai');

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.post('/rewrite', async (req, res) => {
  const { text, tone } = req.body;

  if (!text || !tone) {
    return res.status(400).json({ error: 'Text and tone are required' });
  }

  try {
    const prompt = `Rewrite the following text in a ${tone} tone. Do not change the topic, only adjust the tone. Be concise and engaging.`;
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: prompt },
        { role: 'user', content: text },
      ],
    });

    res.json({ rewritten: response.choices[0].message.content });
  } catch (error) {
    console.error('Error rewriting text:', error);
    res.status(500).json({ error: 'Failed to rewrite text' });
  }
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
