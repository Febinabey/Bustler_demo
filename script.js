/* ============================================
   Bustler AI-Assisted Bustle Creation
   Main Application Script
   ============================================ */

// ──────────────────────────────────────────────
// 🔑 GROQ API CONFIGURATION
// Get your free API key from: https://console.groq.com/keys
// Free tier: 30 requests/min, 14,400 requests/day
// ──────────────────────────────────────────────
const GROQ_API_KEY = "YOUR_GROQ_API_KEY_HERE"; // Get free key from https://console.groq.com/keys
const GROQ_MODEL = "llama-3.3-70b-versatile";
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

// ──────────────────────────────────────────────
// Application State
// ──────────────────────────────────────────────
const state = {
  currentStep: 1,
  totalSteps: 4,
  pricingType: 'fixed',
  serviceLocation: 'onsite',
  includedItems: [],
  excludedItems: [],
  cities: [],
  milestones: [],
  keywords: [],
  aiAnswers: {},
  aiQuestionIndex: 0,
  isGenerating: false,
};

// ──────────────────────────────────────────────
// AI Assistant Questions
// ──────────────────────────────────────────────
const AI_QUESTIONS = [
  {
    id: 'service',
    text: "Hey there! 👋 I'm your Bustler AI assistant. Let's create an amazing listing together!\n\nWhat service do you provide? Be as specific as possible.",
    placeholder: "e.g., Professional deep cleaning for homes and offices",
  },
  {
    id: 'audience',
    text: "Great choice! 🎯 Who is your target audience? Who are the ideal customers for this service?",
    placeholder: "e.g., Busy professionals, families, new homeowners",
  },
  {
    id: 'style',
    text: "Love it! 🎨 What style or specialization do you offer? What makes your service unique?",
    placeholder: "e.g., Eco-friendly products, same-day service, certified cleaners",
  },
  {
    id: 'delivery',
    text: "Perfect! ⏰ What is your typical delivery time or turnaround?",
    placeholder: "e.g., Same day for standard cleaning, 2-3 days for deep cleaning",
  },
  {
    id: 'revisions',
    text: "Almost done! 🔄 How many revisions or follow-ups do you provide?",
    placeholder: "e.g., 1 free re-clean within 24 hours if not satisfied",
  },
];

// ──────────────────────────────────────────────
// DOM Elements
// ──────────────────────────────────────────────
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const elements = {
  // Header
  stepLabelHeader: $('#stepLabelHeader'),
  progressFill: $('#progressFill'),

  // Step panels
  steps: [null, $('#step1'), $('#step2'), $('#step3'), $('#step4')],

  // Footer
  backBtn: $('#backBtn'),
  continueBtn: $('#continueBtn'),

  // AI Modal
  aiModal: $('#aiModal'),
  chatArea: $('#chatArea'),
  chatInput: $('#chatInput'),
  chatSendBtn: $('#chatSendBtn'),
  chatInputArea: $('#chatInputArea'),

  // Generating Overlay
  generatingOverlay: $('#generatingOverlay'),

  // Error Modal
  errorModal: $('#errorModal'),
  errorMessage: $('#errorMessage'),

  // Toast
  successToast: $('#successToast'),
  toastMessage: $('#toastMessage'),
};

// ──────────────────────────────────────────────
// Initialization
// ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', init);

function init() {
  setupStepNavigation();
  setupToggleGroups();
  setupCategoryDropdown();
  setupListInputs();
  setupMilestones();
  setupPaymentCalculation();
  setupAIAssistant();
  setupCharCount();
  setupCitySelector();
  updateStepUI();
}

// ──────────────────────────────────────────────
// Step Navigation
// ──────────────────────────────────────────────
function setupStepNavigation() {
  elements.continueBtn.addEventListener('click', () => {
    if (state.currentStep < state.totalSteps) {
      state.currentStep++;
      updateStepUI();
    } else {
      // Launch bustle (final step)
      launchBustle();
    }
  });

  elements.backBtn.addEventListener('click', () => {
    if (state.currentStep > 1) {
      state.currentStep--;
      updateStepUI();
    }
  });

  // Step indicator clicks
  $$('.step-item').forEach(item => {
    item.addEventListener('click', () => {
      const step = parseInt(item.dataset.step);
      state.currentStep = step;
      updateStepUI();
    });
  });
}

function updateStepUI() {
  // Update header label
  elements.stepLabelHeader.textContent = `Step ${state.currentStep} of ${state.totalSteps}`;

  // Update progress bar
  elements.progressFill.style.width = `${(state.currentStep / state.totalSteps) * 100}%`;

  // Show/hide step panels with animation
  elements.steps.forEach((panel, i) => {
    if (!panel) return;
    if (i === state.currentStep) {
      panel.classList.add('active');
      panel.style.animation = 'none';
      panel.offsetHeight; // trigger reflow
      panel.style.animation = '';
    } else {
      panel.classList.remove('active');
    }
  });

  // Update step indicator circles
  for (let i = 1; i <= state.totalSteps; i++) {
    const circle = $(`#stepCircle${i}`);
    const item = $(`#stepItem${i}`);

    circle.className = 'step-circle';
    item.className = 'step-item';

    if (i < state.currentStep) {
      circle.classList.add('completed');
      circle.innerHTML = '✓';
    } else if (i === state.currentStep) {
      circle.classList.add('active');
      item.classList.add('active');
      circle.textContent = i;
    } else {
      circle.classList.add('inactive');
      circle.textContent = i;
    }
  }

  // Show/hide back button
  elements.backBtn.style.display = state.currentStep > 1 ? 'flex' : 'none';

  // Update continue button text
  if (state.currentStep === state.totalSteps) {
    elements.continueBtn.innerHTML = '🎉 Launch Bustle';
    elements.continueBtn.classList.remove('btn-primary');
    elements.continueBtn.classList.add('btn-launch');
  } else {
    elements.continueBtn.textContent = 'Continue';
    elements.continueBtn.classList.add('btn-primary');
    elements.continueBtn.classList.remove('btn-launch');
  }

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ──────────────────────────────────────────────
// Toggle Button Groups
// ──────────────────────────────────────────────
function setupToggleGroups() {
  // Pricing Type
  const pricingBtns = $$('#pricingTypeGroup .toggle-btn');
  const pricingHelper = $('#pricingHelper');
  const fixedPriceGroup = $('#fixedPriceGroup');
  const hourlyRateGroup = $('#hourlyRateGroup');

  const pricingHelpers = {
    fixed: 'One-time project price',
    hourly: 'Price per hour of work',
    custom: 'Negotiate price with client',
  };

  pricingBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      pricingBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.pricingType = btn.dataset.value;
      pricingHelper.textContent = pricingHelpers[state.pricingType];

      fixedPriceGroup.style.display = state.pricingType === 'fixed' ? 'block' : 'none';
      hourlyRateGroup.style.display = state.pricingType === 'hourly' ? 'block' : 'none';
    });
  });

  // Service Location
  const locationBtns = $$('#serviceLocationGroup .toggle-btn');
  locationBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      locationBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.serviceLocation = btn.dataset.value;
    });
  });
}

// ──────────────────────────────────────────────
// Category Dropdown
// ──────────────────────────────────────────────
function setupCategoryDropdown() {
  const input = $('#categoryInput');
  const options = $('#categoryOptions');

  input.addEventListener('click', () => {
    options.classList.toggle('show');
  });

  $$('.category-option').forEach(opt => {
    opt.addEventListener('click', () => {
      input.value = opt.textContent.trim();
      options.classList.remove('show');
    });
  });

  document.addEventListener('click', (e) => {
    if (!$('#categoryDropdown').contains(e.target)) {
      options.classList.remove('show');
    }
  });
}

// ──────────────────────────────────────────────
// List Inputs (Included / Excluded)
// ──────────────────────────────────────────────
function setupListInputs() {
  // What's Included
  setupListInput('includedInput', 'addIncludedBtn', 'includedList', 'includedItems');

  // What's Excluded
  setupListInput('excludedInput', 'addExcludedBtn', 'excludedList', 'excludedItems');
}

function setupListInput(inputId, btnId, listId, stateKey) {
  const input = $(`#${inputId}`);
  const btn = $(`#${btnId}`);
  const list = $(`#${listId}`);

  const addItem = () => {
    const value = input.value.trim();
    if (!value) return;

    state[stateKey].push(value);
    renderListItems(list, stateKey);
    input.value = '';
  };

  btn.addEventListener('click', addItem);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addItem();
    }
  });
}

function renderListItems(container, stateKey) {
  container.innerHTML = state[stateKey].map((item, idx) => `
    <div class="list-item">
      ${item}
      <span class="remove-item" data-idx="${idx}" data-key="${stateKey}">✕</span>
    </div>
  `).join('');

  container.querySelectorAll('.remove-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.idx);
      const key = btn.dataset.key;
      state[key].splice(idx, 1);
      renderListItems(container, key);
    });
  });
}

// ──────────────────────────────────────────────
// Milestones
// ──────────────────────────────────────────────
function setupMilestones() {
  $('#addMilestoneBtn').addEventListener('click', () => {
    if (state.milestones.length >= 3) return;

    state.milestones.push({
      title: '',
      description: '',
      percentage: 0,
    });

    renderMilestones();
    updatePaymentSplit();
  });
}

function renderMilestones() {
  const container = $('#milestonesContainer');
  container.innerHTML = state.milestones.map((m, idx) => `
    <div class="milestone-item">
      <div class="milestone-item-header">
        <h4>Milestone ${idx + 1}</h4>
        <button class="milestone-remove" data-idx="${idx}" type="button">✕</button>
      </div>
      <div class="form-group">
        <label>Title</label>
        <input type="text" class="milestone-title" data-idx="${idx}" value="${m.title}" placeholder="e.g., Initial Draft">
      </div>
      <div class="form-group">
        <label>Description</label>
        <input type="text" class="milestone-desc" data-idx="${idx}" value="${m.description}" placeholder="Describe this milestone">
      </div>
      <div class="form-group">
        <label>Percentage (%)</label>
        <input type="number" class="milestone-pct" data-idx="${idx}" value="${m.percentage}" min="0" max="100">
      </div>
    </div>
  `).join('');

  // Event listeners
  container.querySelectorAll('.milestone-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      state.milestones.splice(parseInt(btn.dataset.idx), 1);
      renderMilestones();
      updatePaymentSplit();
    });
  });

  container.querySelectorAll('.milestone-title').forEach(input => {
    input.addEventListener('input', () => {
      state.milestones[parseInt(input.dataset.idx)].title = input.value;
    });
  });

  container.querySelectorAll('.milestone-desc').forEach(input => {
    input.addEventListener('input', () => {
      state.milestones[parseInt(input.dataset.idx)].description = input.value;
    });
  });

  container.querySelectorAll('.milestone-pct').forEach(input => {
    input.addEventListener('input', () => {
      state.milestones[parseInt(input.dataset.idx)].percentage = parseInt(input.value) || 0;
      updatePaymentSplit();
    });
  });

  $('#milestoneCount').textContent = `${state.milestones.length}/3`;

  if (state.milestones.length >= 3) {
    $('#addMilestoneBtn').style.display = 'none';
  } else {
    $('#addMilestoneBtn').style.display = 'flex';
  }
}

// ──────────────────────────────────────────────
// Payment Split Calculation
// ──────────────────────────────────────────────
function setupPaymentCalculation() {
  const advanceInput = $('#advancePercentage');
  advanceInput.addEventListener('input', () => {
    const val = parseInt(advanceInput.value) || 0;
    $('#advancePercentageDisplay').textContent = `${val}%`;
    updatePaymentSplit();
  });
}

function updatePaymentSplit() {
  const advance = parseInt($('#advancePercentage').value) || 0;
  const milestoneTotal = state.milestones.reduce((sum, m) => sum + m.percentage, 0);
  const total = advance + milestoneTotal;
  const remaining = 100 - total;

  $('#totalSplitPercentage').textContent = `${total}%`;
  $('#remainingBadge').textContent = `${Math.max(0, remaining)}% remaining`;

  const splitCard = $('#paymentSplitCard');
  const splitInfo = $('#splitInfo');

  if (total === 100) {
    splitCard.style.borderColor = '#2A9D8F';
    splitCard.style.background = '#E8F5F3';
    splitInfo.style.color = '#2A9D8F';
    splitInfo.textContent = 'Payment split is complete! ✓';
    $('#totalSplitPercentage').style.color = '#2A9D8F';
  } else if (total > 100) {
    splitCard.style.borderColor = '#D94F4F';
    splitCard.style.background = '#FFF0F0';
    splitInfo.style.color = '#D94F4F';
    splitInfo.textContent = `Total exceeds 100%. Remove ${total - 100}%.`;
    $('#totalSplitPercentage').style.color = '#D94F4F';
  } else {
    splitCard.style.borderColor = '';
    splitCard.style.background = '';
    splitInfo.style.color = '';
    splitInfo.textContent = `Total is ${total}%. Add ${remaining}% more to reach 100%.`;
    $('#totalSplitPercentage').style.color = '';
  }
}

// ──────────────────────────────────────────────
// Character Count
// ──────────────────────────────────────────────
function setupCharCount() {
  const titleInput = $('#bustleTitle');
  const charCount = $('#titleCharCount');

  titleInput.addEventListener('input', () => {
    charCount.textContent = titleInput.value.length;
  });
}

// ──────────────────────────────────────────────
// City Selector (simplified)
// ──────────────────────────────────────────────
function setupCitySelector() {
  const btn = $('#serviceCitiesBtn');
  const container = $('#cityTags');

  const cities = ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Lucknow'];

  btn.addEventListener('click', () => {
    // Simple city selection - cycle through adding sample cities
    const availableCities = cities.filter(c => !state.cities.includes(c));
    if (availableCities.length === 0) return;

    state.cities.push(availableCities[0]);
    renderCities(container);
  });
}

function renderCities(container) {
  container.innerHTML = state.cities.map((city, idx) => `
    <div class="city-tag">
      📍 ${city}
      <span class="remove-city" data-idx="${idx}">✕</span>
    </div>
  `).join('');

  container.querySelectorAll('.remove-city').forEach(btn => {
    btn.addEventListener('click', () => {
      state.cities.splice(parseInt(btn.dataset.idx), 1);
      renderCities(container);
    });
  });
}

// ──────────────────────────────────────────────
// AI Chat Assistant
// ──────────────────────────────────────────────
function setupAIAssistant() {
  // Open modal
  $('#aiGenerateBtn').addEventListener('click', openAIModal);

  // Close modal
  $('#modalCloseBtn').addEventListener('click', closeAIModal);
  elements.aiModal.addEventListener('click', (e) => {
    if (e.target === elements.aiModal) closeAIModal();
  });

  // Send message
  elements.chatSendBtn.addEventListener('click', handleChatSend);
  elements.chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleChatSend();
    }
  });

  // Auto-resize chat input
  elements.chatInput.addEventListener('input', () => {
    elements.chatInput.style.height = 'auto';
    elements.chatInput.style.height = Math.min(elements.chatInput.scrollHeight, 80) + 'px';
  });

  // Error dismiss
  $('#errorDismissBtn').addEventListener('click', () => {
    elements.errorModal.classList.remove('active');
    openAIModal();
  });
}

function openAIModal() {
  state.aiQuestionIndex = 0;
  state.aiAnswers = {};
  elements.chatArea.innerHTML = '';
  elements.chatInput.value = '';

  elements.aiModal.classList.add('active');
  document.body.style.overflow = 'hidden';

  updateModalSteps();

  // Show first question with a slight delay for animation effect
  setTimeout(() => {
    addAIMessage(AI_QUESTIONS[0].text);
    elements.chatInput.placeholder = AI_QUESTIONS[0].placeholder;
    elements.chatInput.focus();
  }, 400);
}

function closeAIModal() {
  elements.aiModal.classList.remove('active');
  document.body.style.overflow = '';
}

function updateModalSteps() {
  $$('.modal-step-dot').forEach((dot, i) => {
    dot.className = 'modal-step-dot';
    if (i < state.aiQuestionIndex) {
      dot.classList.add('completed');
    } else if (i === state.aiQuestionIndex) {
      dot.classList.add('active');
    }
  });
}

function addAIMessage(text) {
  const msg = document.createElement('div');
  msg.className = 'chat-message ai';
  msg.innerHTML = `
    <div class="chat-avatar ai-avatar">🤖</div>
    <div class="chat-bubble">${text.replace(/\n/g, '<br>')}</div>
  `;
  elements.chatArea.appendChild(msg);
  scrollChatToBottom();
}

function addUserMessage(text) {
  const msg = document.createElement('div');
  msg.className = 'chat-message user';
  msg.innerHTML = `
    <div class="chat-avatar user-avatar">👤</div>
    <div class="chat-bubble">${text}</div>
  `;
  elements.chatArea.appendChild(msg);
  scrollChatToBottom();
}

function showTypingIndicator() {
  const indicator = document.createElement('div');
  indicator.className = 'typing-indicator';
  indicator.id = 'typingIndicator';
  indicator.innerHTML = `
    <div class="typing-dot"></div>
    <div class="typing-dot"></div>
    <div class="typing-dot"></div>
  `;
  elements.chatArea.appendChild(indicator);
  scrollChatToBottom();
}

function removeTypingIndicator() {
  const indicator = $('#typingIndicator');
  if (indicator) indicator.remove();
}

function scrollChatToBottom() {
  elements.chatArea.scrollTop = elements.chatArea.scrollHeight;
}

async function handleChatSend() {
  const answer = elements.chatInput.value.trim();
  if (!answer || state.isGenerating) return;

  // Store answer
  const currentQuestion = AI_QUESTIONS[state.aiQuestionIndex];
  state.aiAnswers[currentQuestion.id] = answer;

  // Show user message
  addUserMessage(answer);
  elements.chatInput.value = '';
  elements.chatInput.style.height = 'auto';

  state.aiQuestionIndex++;
  updateModalSteps();

  if (state.aiQuestionIndex < AI_QUESTIONS.length) {
    // Show next question after a brief typing animation
    showTypingIndicator();
    await sleep(800);
    removeTypingIndicator();

    const nextQ = AI_QUESTIONS[state.aiQuestionIndex];
    addAIMessage(nextQ.text);
    elements.chatInput.placeholder = nextQ.placeholder;
    elements.chatInput.focus();
  } else {
    // All questions answered — generate with AI
    showTypingIndicator();
    await sleep(600);
    removeTypingIndicator();
    addAIMessage("Awesome! 🚀 I have everything I need. Let me generate your bustle listing now...");

    await sleep(1000);
    closeAIModal();
    await generateWithAI();
  }
}

// ──────────────────────────────────────────────
// Groq API Integration (Llama 3.3 70B)
// ──────────────────────────────────────────────
async function generateWithAI() {
  state.isGenerating = true;
  showGeneratingOverlay();

  const prompt = buildGeminiPrompt();

  try {
    // Animate generating steps
    animateGenStep('genStep1', 300);
    animateGenStep('genStep2', 1200);
    animateGenStep('genStep3', 2200);

    // Call Groq API
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          {
            role: "system",
            content: "You are Bustler's AI-Assisted Bustle Creation Assistant. You generate professional, marketplace-optimized service listings. You respond ONLY with valid JSON — no markdown, no explanation, no wrapping."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 2048,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const errMsg = errData.error?.message || '';

      if (response.status === 429) {
        throw new Error('Rate limit reached. Please wait a moment and try again.');
      } else if (response.status === 401) {
        throw new Error('Invalid API key. Please update your Groq API key in script.js.');
      } else {
        throw new Error(`API error (${response.status}): ${errMsg || 'Unknown error'}`);
      }
    }

    const data = await response.json();
    const generatedText = data.choices?.[0]?.message?.content;

    if (!generatedText) {
      throw new Error('AI returned an empty response. Please try again.');
    }

    const generated = parseJSON(generatedText);

    animateGenStep('genStep4', 0);
    await sleep(800);

    // Auto-fill the form with AI-generated data
    autoFillForm(generated);

    hideGeneratingOverlay();
    showToast('✨ Bustle generated successfully!');

  } catch (error) {
    console.error('AI Generation Error:', error);
    hideGeneratingOverlay();
    showError(error.message || 'Failed to generate content. Please check your API key and try again.');
  } finally {
    state.isGenerating = false;
  }
}

function buildGeminiPrompt() {
  const service = state.aiAnswers.service || '';
  const audience = state.aiAnswers.audience || '';
  const style = state.aiAnswers.style || '';
  const delivery = state.aiAnswers.delivery || '';
  const revisions = state.aiAnswers.revisions || '';

  return `You are Bustler's AI-Assisted Bustle Creation Assistant.

ROLE: Help create a professional, clear, marketplace-optimized service listing based on the user's answers below. 

RULES:
- Never invent skills, certifications, or capabilities the user has not mentioned.
- Never exaggerate experience or qualifications.
- Keep descriptions concise, clear, and buyer-focused.
- Suggest realistic pricing (in INR) and delivery timelines.
- Generate content that fits directly into Bustler's form fields.

USER'S ANSWERS:
- Service: "${service}"
- Target Audience: "${audience}"
- Style/Specialization: "${style}"
- Delivery Time: "${delivery}"
- Revisions/Guarantee: "${revisions}"

Generate a JSON object with these fields:

1. "title" — Professional bustle title. Directly describe the service. Max 80 chars.
2. "category" — Pick the best fit from: "Home Services", "Design & Creative", "Technology", "Education & Tutoring", "Health & Wellness", "Events & Entertainment", "Beauty & Personal Care", "Automotive", "Photography & Video", "Writing & Content", "Consulting", "Fitness & Training".
3. "shortDescription" — One-liner summarizing the value for buyers. Max 120 chars.
4. "fullDescription" — 2-3 concise paragraphs. Mention what the service includes, how the delivery timeline works (${delivery}), and the revision policy (${revisions}). Use bullet points for key features. Be honest and professional.
5. "suggestedPrice" — Realistic price in INR (integer only). Base it on the service type and Indian market rates.
6. "pricingType" — "fixed" or "hourly", whichever fits the service better.
7. "estimatedDuration" — Object with "days", "hours", "minutes" (integers). Derive from the delivery time answer.
8. "keywords" — 5 relevant, searchable tags for this service.
9. "whatsIncluded" — 3 specific deliverables included, based only on what the user described.
10. "whatsExcluded" — 2 items not included, to set clear buyer expectations.
11. "maxBookings" — Realistic parallel booking capacity (1-5).
12. "serviceLocation" — "online", "onsite", or "both" based on the service nature.

Return ONLY valid JSON. No markdown, no explanation, no wrapping.`;
}

// ──────────────────────────────────────────────
// Smart Fallback — uses user's answers directly
// ──────────────────────────────────────────────

// Cleans up conversational input into a professional noun phrase
// "I edit videos" → "Video Editing"
// "i do graphic design" → "Graphic Design"
// "for gamers and content creators" → "Gamers and Content Creators"
function cleanServiceInput(raw) {
  let text = raw.trim();
  // Remove leading "I " / "i " / "I'm a " / "I do " / "I provide " etc.
  text = text.replace(/^(i\s+(am\s+a\s+|do\s+|provide\s+|offer\s+|make\s+|create\s+|give\s+)?)/i, '');
  // Remove leading "my " 
  text = text.replace(/^my\s+/i, '');
  text = text.trim();
  // Capitalize first letter of each word
  return text.replace(/\b\w/g, c => c.toUpperCase());
}

function cleanAudienceInput(raw) {
  let text = raw.trim();
  // Remove leading "for " to prevent "For for gamers"
  text = text.replace(/^for\s+/i, '');
  text = text.trim();
  return text.replace(/\b\w/g, c => c.toUpperCase());
}

// Converts a verb-based service ("edit videos") into a noun phrase ("Video Editing")
function toServiceNoun(raw) {
  const text = raw.trim().toLowerCase();
  // Common verb → noun conversions
  const conversions = [
    [/\b(i\s+)?(edit|editing)\s+(video|videos)\b/, 'Video Editing'],
    [/\b(i\s+)?(edit|editing)\s+(photo|photos|image|images)\b/, 'Photo Editing'],
    [/\b(i\s+)?(design|designing)\s+(.+)/, m => `${m[3].replace(/\b\w/g, c => c.toUpperCase())} Design`],
    [/\b(i\s+)?(teach|teaching)\s+(.+)/, m => `${m[3].replace(/\b\w/g, c => c.toUpperCase())} Tutoring`],
    [/\b(i\s+)?(clean|cleaning)\s+(.+)/, m => `${m[3].replace(/\b\w/g, c => c.toUpperCase())} Cleaning`],
    [/\b(i\s+)?(write|writing)\s+(.+)/, m => `${m[3].replace(/\b\w/g, c => c.toUpperCase())} Writing`],
    [/\b(i\s+)?(develop|developing|build|building)\s+(.+)/, m => `${m[3].replace(/\b\w/g, c => c.toUpperCase())} Development`],
    [/\b(i\s+)?(cook|cooking)\b/, 'Professional Cooking'],
    [/\b(i\s+)?(photograph|photography|shoot)\b/, 'Photography'],
  ];

  for (const [pattern, replacement] of conversions) {
    const match = text.match(pattern);
    if (match) {
      return typeof replacement === 'function' ? replacement(match) : replacement;
    }
  }

  // Fallback: just clean it up
  return cleanServiceInput(raw);
}

function buildSmartFallback() {
  const rawService = state.aiAnswers.service || 'Professional Service';
  const rawAudience = state.aiAnswers.audience || 'clients';
  const rawStyle = state.aiAnswers.style || 'high-quality work';
  const rawDelivery = state.aiAnswers.delivery || '2-3 days';
  const rawRevisions = state.aiAnswers.revisions || '1 revision included';

  // Clean up all inputs
  const serviceName = toServiceNoun(rawService);
  const audience = cleanAudienceInput(rawAudience);
  const style = cleanServiceInput(rawStyle);
  const delivery = rawDelivery.trim();
  const revisions = rawRevisions.trim();

  // Smart category detection — order matters! More specific first.
  const serviceLower = (rawService + ' ' + rawStyle).toLowerCase();
  const categoryRules = [
    { keys: ['video', 'edit', 'montage', 'reel', 'cinemat', 'film', 'shoot', 'photo', 'camera'], cat: 'Photography & Video' },
    { keys: ['design', 'graphic', 'logo', 'ui', 'ux', 'illustrat', 'brand', 'poster', 'banner'], cat: 'Design & Creative' },
    { keys: ['web', 'app', 'software', 'code', 'develop', 'program', 'seo', 'data'], cat: 'Technology' },
    { keys: ['clean', 'plumb', 'electri', 'repair', 'paint', 'home', 'house', 'garden'], cat: 'Home Services' },
    { keys: ['tutor', 'teach', 'coach', 'lesson', 'cours', 'educat', 'mentor', 'academ'], cat: 'Education & Tutoring' },
    { keys: ['health', 'medic', 'therap', 'yoga', 'diet', 'nutri', 'wellness', 'mental'], cat: 'Health & Wellness' },
    { keys: ['event', 'party', 'dj', 'entertain', 'wedding', 'music', 'anchor', 'emcee'], cat: 'Events & Entertainment' },
    { keys: ['beauty', 'hair', 'makeup', 'salon', 'spa', 'nail', 'skin', 'bridal'], cat: 'Beauty & Personal Care' },
    { keys: ['car ', 'auto', 'vehicle', 'mechanic', 'driv', 'bike'], cat: 'Automotive' },
    { keys: ['writ', 'content', 'copy', 'blog', 'article', 'script', 'caption'], cat: 'Writing & Content' },
    { keys: ['consult', 'strateg', 'advis', 'business', 'market', 'financ', 'plan'], cat: 'Consulting' },
    { keys: ['fit', 'gym', 'workout', 'personal train', 'exercise', 'zumba'], cat: 'Fitness & Training' },
  ];

  let detectedCategory = 'Consulting';
  for (const entry of categoryRules) {
    if (entry.keys.some(k => serviceLower.includes(k))) {
      detectedCategory = entry.cat;
      break;
    }
  }

  // Parse delivery time
  const deliveryLower = delivery.toLowerCase();
  let days = 1, hours = 0, minutes = 0;
  const dayMatch = deliveryLower.match(/(\d+)\s*day/);
  const hourMatch = deliveryLower.match(/(\d+)\s*hour/);
  const minMatch = deliveryLower.match(/(\d+)\s*min/);
  const weekMatch = deliveryLower.match(/(\d+)\s*week/);
  if (weekMatch) days = parseInt(weekMatch[1]) * 7;
  else if (dayMatch) days = parseInt(dayMatch[1]);
  else if (hourMatch) { hours = parseInt(hourMatch[1]); days = 0; }
  else if (minMatch) { minutes = parseInt(minMatch[1]); days = 0; }
  if (deliveryLower.includes('same day') || deliveryLower.includes('instant')) { days = 0; hours = 4; }

  // Pricing based on category
  const priceMap = {
    'Home Services': 999, 'Design & Creative': 2499, 'Technology': 4999,
    'Education & Tutoring': 799, 'Health & Wellness': 1499, 'Events & Entertainment': 3999,
    'Beauty & Personal Care': 999, 'Automotive': 1999, 'Photography & Video': 2999,
    'Writing & Content': 1999, 'Consulting': 3499, 'Fitness & Training': 1499,
  };

  // Online or onsite
  const onlineKeywords = ['online', 'remote', 'digital', 'virtual', 'web', 'app', 'software', 'content', 'design', 'edit', 'video', 'write', 'tutor'];
  const isOnline = onlineKeywords.some(k => serviceLower.includes(k));

  // Build natural keywords from meaningful words across all answers
  const stopWords = ['and', 'the', 'for', 'with', 'that', 'this', 'are', 'was', 'will', 'can', 'have', 'been', 'from', 'they', 'who', 'what', 'your', 'you', 'our', 'also', 'like', 'just', 'very', 'edit', 'provide', 'offer', 'make', 'give', 'need', 'want'];
  const allText = `${serviceName} ${style} ${audience}`;
  const words = allText.split(/[\s,&]+/)
    .map(w => w.replace(/[^a-zA-Z]/g, ''))
    .filter(w => w.length > 3 && !stopWords.includes(w.toLowerCase()));
  const uniqueKeywords = [...new Set(words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))];
  // Add category-related keyword
  uniqueKeywords.push(detectedCategory.split('&')[0].trim());
  const keywords = uniqueKeywords.slice(0, 5);

  // Build the professional title
  const title = `Professional ${serviceName} for ${audience}`;

  // Build natural short description
  const shortDesc = `Expert ${serviceName.toLowerCase()} with ${style.toLowerCase()}, crafted specifically for ${audience.toLowerCase()}.`;

  // Build natural full description
  const fullDesc = `Looking for professional ${serviceName.toLowerCase()}? You've come to the right place.\n\nI offer ${style.toLowerCase()}, designed specifically for ${audience.toLowerCase()}. Every project receives dedicated attention to ensure the final result exceeds your expectations.\n\nHere's what you can expect when you book this service:\n• Specialization: ${style}\n• Turnaround time: ${delivery}\n• Revisions: ${revisions}\n• Personalized approach tailored to your needs\n\nWhether you're a first-time client or a returning customer, I'm committed to delivering consistent, high-quality results on time.`;

  return {
    title: title.length > 80 ? title.substring(0, 77) + '...' : title,
    category: detectedCategory,
    shortDescription: shortDesc.length > 120 ? shortDesc.substring(0, 117) + '...' : shortDesc,
    fullDescription: fullDesc,
    suggestedPrice: priceMap[detectedCategory] || 1999,
    pricingType: 'fixed',
    estimatedDuration: { days, hours, minutes },
    keywords: keywords,
    whatsIncluded: [
      `Complete ${serviceName.toLowerCase()} delivery`,
      `${revisions.charAt(0).toUpperCase() + revisions.slice(1)}`,
      `Delivery within ${delivery}`
    ],
    whatsExcluded: [
      'Work beyond the agreed scope',
      'Rush delivery (available at extra cost)'
    ],
    maxBookings: isOnline ? 3 : 2,
    serviceLocation: isOnline ? 'online' : 'onsite'
  };
}

function autoFillForm(data) {
  // Navigate to step 1 first
  state.currentStep = 1;
  updateStepUI();

  // ──────────────────────────────────────────────
  // Step 1: Bustle Basics
  // ──────────────────────────────────────────────
  const titleInput = $('#bustleTitle');
  const shortDescInput = $('#shortDesc');
  const fullDescInput = $('#fullDesc');
  const categoryInput = $('#categoryInput');

  typewriterFill(titleInput, data.title || '');
  setTimeout(() => {
    $('#titleCharCount').textContent = (data.title || '').length;
  }, 500);

  if (data.category) {
    const categoryMap = {
      'Home Services': '🏠 Home Services',
      'Design & Creative': '🎨 Design & Creative',
      'Technology': '💻 Technology',
      'Education & Tutoring': '📚 Education & Tutoring',
      'Health & Wellness': '🏥 Health & Wellness',
      'Events & Entertainment': '🎉 Events & Entertainment',
      'Beauty & Personal Care': '💅 Beauty & Personal Care',
      'Automotive': '🚗 Automotive',
      'Photography & Video': '📸 Photography & Video',
      'Writing & Content': '✍️ Writing & Content',
      'Consulting': '📊 Consulting',
      'Fitness & Training': '🏋️ Fitness & Training',
    };
    categoryInput.value = categoryMap[data.category] || data.category;
    categoryInput.classList.add('ai-filled');
  }

  setTimeout(() => {
    typewriterFill(shortDescInput, data.shortDescription || '');
  }, 300);

  setTimeout(() => {
    typewriterFill(fullDescInput, data.fullDescription || '');
  }, 600);

  // Keywords
  if (data.keywords && data.keywords.length > 0) {
    state.keywords = data.keywords;
    const keywordsGroup = $('#keywordsGroup');
    keywordsGroup.style.display = 'block';

    const container = $('#keywordsContainer');
    container.innerHTML = data.keywords.map(kw => `
      <div class="keyword-tag">
        ${kw}
        <span class="remove-keyword" data-kw="${kw}">✕</span>
      </div>
    `).join('');

    container.querySelectorAll('.remove-keyword').forEach(btn => {
      btn.addEventListener('click', () => {
        const kw = btn.dataset.kw;
        state.keywords = state.keywords.filter(k => k !== kw);
        btn.parentElement.remove();
      });
    });
    keywordsGroup.classList.add('ai-filled');
  }

  // ──────────────────────────────────────────────
  // Step 2: Pricing & Duration
  // ──────────────────────────────────────────────
  if (data.suggestedPrice) {
    const pricingType = data.pricingType || 'fixed';
    state.pricingType = pricingType;

    $$('#pricingTypeGroup .toggle-btn').forEach(btn => {
      btn.classList.remove('active');
      if (btn.dataset.value === pricingType) {
        btn.classList.add('active');
      }
    });

    if (pricingType === 'fixed') {
      $('#fixedPriceGroup').style.display = 'block';
      $('#hourlyRateGroup').style.display = 'none';
      $('#fixedPrice').value = data.suggestedPrice;
      $('#fixedPrice').classList.add('ai-filled');
    } else if (pricingType === 'hourly') {
      $('#fixedPriceGroup').style.display = 'none';
      $('#hourlyRateGroup').style.display = 'block';
      $('#hourlyRate').value = data.suggestedPrice;
      $('#hourlyRate').classList.add('ai-filled');
    }
  }

  if (data.estimatedDuration) {
    $('#durationDays').value = data.estimatedDuration.days || 0;
    $('#durationHours').value = data.estimatedDuration.hours || 0;
    $('#durationMinutes').value = data.estimatedDuration.minutes || 0;
    $('#durationDays').classList.add('ai-filled');
    $('#durationHours').classList.add('ai-filled');
    $('#durationMinutes').classList.add('ai-filled');
  }

  if (data.serviceLocation) {
    state.serviceLocation = data.serviceLocation;
    $$('#serviceLocationGroup .toggle-btn').forEach(btn => {
      btn.classList.remove('active');
      if (btn.dataset.value === data.serviceLocation) {
        btn.classList.add('active');
      }
    });
  }

  if (data.maxBookings) {
    $('#maxBookings').value = data.maxBookings;
    $('#maxBookings').classList.add('ai-filled');
  }

  // ──────────────────────────────────────────────
  // Step 3: Payment Structure
  // ──────────────────────────────────────────────
  // Set advance payment percentage (usually 30% or 40% for AI generated)
  const advanceVal = data.advancePayment || 30;
  const advanceInput = $('#advancePercentage');
  advanceInput.value = advanceVal;
  advanceInput.classList.add('ai-filled');
  $('#advancePercentageDisplay').textContent = `${advanceVal}%`;

  // Set milestones (split remainder of 100%)
  if (data.milestones && data.milestones.length > 0) {
    state.milestones = data.milestones;
  } else {
    // Generate default split milestones if none provided by AI
    const remainingPct = 100 - advanceVal;
    const splitVal = Math.floor(remainingPct / 2);
    state.milestones = [
      { title: 'Project Kickoff & Setup', description: 'Initial requirements alignment', percentage: splitVal },
      { title: 'Final Handover & Launch', description: 'Delivery of completed work assets', percentage: remainingPct - splitVal }
    ];
  }
  renderMilestones();
  updatePaymentSplit();

  // ──────────────────────────────────────────────
  // Step 4: Final Details
  // ──────────────────────────────────────────────
  // What's Included
  if (data.whatsIncluded && data.whatsIncluded.length > 0) {
    state.includedItems = data.whatsIncluded;
    renderListItems($('#includedList'), 'includedItems');
  } else {
    state.includedItems = ["Standard deliverable files", "Source project files", "1 minor modification round"];
    renderListItems($('#includedList'), 'includedItems');
  }

  // What's Excluded
  if (data.whatsExcluded && data.whatsExcluded.length > 0) {
    state.excludedItems = data.whatsExcluded;
    renderListItems($('#excludedList'), 'excludedItems');
  } else {
    state.excludedItems = ["Additional revision cycles", "Paid third-party assets"];
    renderListItems($('#excludedList'), 'excludedItems');
  }

  // Service Cities
  if (data.serviceLocation === 'online') {
    state.cities = [];
    $('#cityTags').innerHTML = `<div style="font-size: 13px; color: var(--primary-dark); font-style: italic;">Online Service (No city limits)</div>`;
  } else {
    state.cities = ["Mumbai", "Delhi", "Bangalore"];
    renderCities($('#cityTags'));
  }
}

function typewriterFill(input, text) {
  input.value = '';
  input.classList.add('ai-filled');
  let i = 0;
  const speed = Math.max(10, Math.min(30, 1000 / text.length));

  function type() {
    if (i < text.length) {
      input.value += text.charAt(i);
      i++;
      // Trigger input event for char counts
      input.dispatchEvent(new Event('input'));
      setTimeout(type, speed);
    }
  }

  type();
}

// ──────────────────────────────────────────────
// Generating Overlay Animation
// ──────────────────────────────────────────────
function showGeneratingOverlay() {
  elements.generatingOverlay.classList.add('active');
  document.body.style.overflow = 'hidden';

  // Reset all steps
  for (let i = 1; i <= 4; i++) {
    const step = $(`#genStep${i}`);
    step.className = 'gen-step';
    step.querySelector('.gen-step-icon').textContent = '⏳';
  }
}

function hideGeneratingOverlay() {
  elements.generatingOverlay.classList.remove('active');
  document.body.style.overflow = '';
}

function animateGenStep(stepId, delay) {
  setTimeout(() => {
    const step = $(`#${stepId}`);
    step.classList.add('active');
    step.querySelector('.gen-step-icon').textContent = '⚡';

    // Mark previous steps as done
    const stepNum = parseInt(stepId.replace('genStep', ''));
    for (let i = 1; i < stepNum; i++) {
      const prev = $(`#genStep${i}`);
      prev.classList.remove('active');
      prev.classList.add('done');
      prev.querySelector('.gen-step-icon').textContent = '✅';
    }
  }, delay);
}

// ──────────────────────────────────────────────
// Toast Notifications
// ──────────────────────────────────────────────
function showToast(message) {
  const toast = elements.successToast;
  elements.toastMessage.textContent = message;
  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// ──────────────────────────────────────────────
// Error Modal
// ──────────────────────────────────────────────
function showError(message) {
  elements.errorMessage.textContent = message;
  elements.errorModal.classList.add('active');
}

// ──────────────────────────────────────────────
// Launch Bustle
// ──────────────────────────────────────────────
function launchBustle() {
  // Collect all form data
  const formData = {
    title: $('#bustleTitle').value,
    category: $('#categoryInput').value,
    shortDescription: $('#shortDesc').value,
    fullDescription: $('#fullDesc').value,
    keywords: state.keywords,
    pricingType: state.pricingType,
    price: state.pricingType === 'fixed' ? $('#fixedPrice').value : $('#hourlyRate')?.value,
    duration: {
      days: $('#durationDays').value,
      hours: $('#durationHours').value,
      minutes: $('#durationMinutes').value,
    },
    serviceLocation: state.serviceLocation,
    maxBookings: $('#maxBookings').value,
    advancePayment: $('#advancePercentage').value,
    milestones: state.milestones,
    included: state.includedItems,
    excluded: state.excludedItems,
    cities: state.cities,
  };

  console.log('🎉 Bustle Data:', formData);
  showToast('🎉 Bustle launched successfully!');

  // In a real app, this would send to an API
}

// ──────────────────────────────────────────────
// Utility
// ──────────────────────────────────────────────
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function parseJSON(text) {
  try {
    return JSON.parse(text);
  } catch {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    } else {
      throw new Error('Could not parse AI response');
    }
  }
}

