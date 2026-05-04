const axios = require('axios');
const User = require('../models/User');

// @route   POST /api/ai/recommend-doctor
// @access  Patient only
exports.recommendDoctor = async (req, res) => {
  try {
    const { symptoms } = req.body;

    if (!symptoms || symptoms.trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Please describe your symptoms in more detail (min 5 characters)'
      });
    }

    let recommendation;

    // Try local Python Flask ML model first
    try {
      const mlResponse = await axios.post(
        `${process.env.AI_SERVICE_URL}/predict`,
        { symptoms },
        { timeout: 5000 }
      );
      recommendation = mlResponse.data;
      console.log('✅ ML model responded:', recommendation);

    } catch (mlError) {
      console.log('⚠️  Local ML model unavailable:', mlError.message);
      
      // Fallback: simple rule-based recommendation
      // Replace this with OpenAI if you have API key
      recommendation = getFallbackRecommendation(symptoms);
    }

    // Fetch matching doctors from DB based on predicted specializations
    const matchingDoctors = await User.find({
      role: 'doctor',
      isApproved: true,
      specialization: { $in: recommendation.specializations }
    }).select('name specialization email');

    res.json({
      success: true,
      recommendation: {
        ...recommendation,
        availableDoctors: matchingDoctors
      }
    });

  } catch (error) {
    console.error('AI Controller Error:', error.message);
    res.status(500).json({
      success: false,
      message: 'AI service error: ' + error.message
    });
  }
};

// Simple fallback if Python service is down
const getFallbackRecommendation = (symptoms) => {
  const s = symptoms.toLowerCase();

  let specializations = ['General Physician'];

  if (s.includes('chest') || s.includes('heart') || s.includes('palpitation')) {
    specializations = ['Cardiologist', 'General Physician', 'Pulmonologist'];
  } else if (s.includes('headache') || s.includes('brain') || s.includes('seizure') || s.includes('dizziness')) {
    specializations = ['Neurologist', 'General Physician', 'ENT Specialist'];
  } else if (s.includes('skin') || s.includes('rash') || s.includes('itching') || s.includes('acne')) {
    specializations = ['Dermatologist', 'General Physician'];
  } else if (s.includes('stomach') || s.includes('digestion') || s.includes('vomit') || s.includes('diarrhea')) {
    specializations = ['Gastroenterologist', 'General Physician'];
  } else if (s.includes('bone') || s.includes('joint') || s.includes('knee') || s.includes('back pain')) {
    specializations = ['Orthopedist', 'General Physician', 'Rheumatologist'];
  } else if (s.includes('breath') || s.includes('cough') || s.includes('lung') || s.includes('asthma')) {
    specializations = ['Pulmonologist', 'General Physician'];
  } else if (s.includes('eye') || s.includes('vision') || s.includes('blur')) {
    specializations = ['Ophthalmologist', 'General Physician'];
  } else if (s.includes('ear') || s.includes('nose') || s.includes('throat') || s.includes('sinus')) {
    specializations = ['ENT Specialist', 'General Physician'];
  } else if (s.includes('diabetes') || s.includes('thyroid') || s.includes('hormone') || s.includes('weight')) {
    specializations = ['Endocrinologist', 'General Physician'];
  } else if (s.includes('anxiety') || s.includes('depression') || s.includes('mental') || s.includes('sleep')) {
    specializations = ['Psychiatrist', 'General Physician'];
  } else if (s.includes('urine') || s.includes('kidney') || s.includes('bladder')) {
    specializations = ['Urologist', 'General Physician'];
  } else if (s.includes('period') || s.includes('pregnancy') || s.includes('gynec')) {
    specializations = ['Gynecologist', 'General Physician'];
  }

  const urgentKeywords = ['severe', 'extreme', 'emergency', 'unconscious', 'bleeding', 'stroke', 'attack'];
  const urgency = urgentKeywords.some(k => s.includes(k)) ? 'high' : 
                  s.includes('mild') ? 'low' : 'medium';

  return {
    specializations,
    confidence: specializations.map((_, i) => 
      i === 0 ? 75 : i === 1 ? 18 : 7
    ),
    reasoning: `Based on your symptoms, we recommend consulting a ${specializations[0]}.`,
    urgency,
    disclaimer: 'This is an AI-generated recommendation only. It is not a medical diagnosis. Please consult a qualified doctor.'
  };
};