const mongoose = require('mongoose');
const OpenAI = require('openai');
const Course = require('../models/Course');

function validatePlanItems(parsed) {
  const items = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.plan) ? parsed.plan : null;

  if (!items || items.length === 0) {
    return null;
  }

  const normalized = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') {
      return null;
    }

    const title = typeof item.title === 'string' ? item.title.trim() : '';
    const description = typeof item.description === 'string' ? item.description.trim() : '';
    const estimatedHours = Number(item.estimatedHours);

    if (!title || !description || !Number.isFinite(estimatedHours) || estimatedHours <= 0) {
      return null;
    }

    normalized.push({
      title,
      description,
      estimatedHours: Math.round(estimatedHours * 10) / 10,
    });
  }

  return normalized;
}

async function generateStudyPlan(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid course ID' });
    }

    const course = await Course.findOne({ _id: id, userId: req.userId });
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const goal = typeof req.body.goal === 'string' ? req.body.goal.trim() : '';
    const hours = Number(req.body.hours);

    if (!goal) {
      return res.status(400).json({ message: 'Study goal is required' });
    }

    if (!Number.isFinite(hours) || hours <= 0) {
      return res.status(400).json({ message: 'Available hours must be a positive number' });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey === 'replace_with_your_openai_api_key') {
      return res.status(503).json({
        message: 'AI service is not configured on the server. You can continue managing tasks manually.',
      });
    }

    const openai = new OpenAI({ apiKey });
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

    const systemPrompt = [
      'You are an academic study planner assistant.',
      'Return ONLY a valid JSON object matching this exact schema:',
      '{ "plan": [ { "title": "string", "description": "string", "estimatedHours": number } ] }',
      'Rules:',
      '- Order items in the recommended study sequence.',
      '- Each estimatedHours must be a positive number.',
      '- The sum of estimatedHours must fit within (be less than or equal to) the user\'s available hours.',
      '- Write title and description in the same language as the study goal (default to Hebrew if unclear).',
      '- Keep descriptions concise and actionable.',
    ].join('\n');

    const userPrompt = [
      `Course name: ${course.name}`,
      course.description ? `Course description: ${course.description}` : null,
      `Study goal: ${goal}`,
      `Available hours: ${hours}`,
    ]
      .filter(Boolean)
      .join('\n');

    const completion = await openai.chat.completions.create({
      model,
      temperature: 0.5,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    });

    const rawContent = completion.choices?.[0]?.message?.content;
    if (!rawContent) {
      return res.status(502).json({
        message: 'AI returned an empty response. Please try again.',
      });
    }

    let parsed;
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      return res.status(502).json({
        message: 'AI returned invalid JSON. Please try again.',
      });
    }

    const plan = validatePlanItems(parsed);
    if (!plan) {
      return res.status(502).json({
        message: 'AI response did not match the expected format. Please try again.',
      });
    }

    // Intentionally do not save the AI response automatically to MongoDB.
    return res.status(200).json({ plan });
  } catch (err) {
    console.error('AI study plan error:', err.message);
    return res.status(502).json({
      message: 'Failed to generate study plan. Please try again later.',
    });
  }
}

module.exports = { generateStudyPlan };
