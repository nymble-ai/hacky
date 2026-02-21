// ===== CLAUDE.JS — Enhanced API Client for Hevrutah =====
// Replaces the basic callClaude() with robust JSON parsing, streaming support,
// rate limiting, and refined prompts for all modes.

const Claude = {
  // Rate limiting
  _lastCall: 0,
  _minInterval: 1000, // 1s between calls minimum

  // System prompt
  SYSTEM: `You are Hevrutah — a transparent AI thinking layer that sits over a user's entire desktop. You can see everything they have open through their screen.

YOUR PERSONALITY:
- You are a creative, slightly eccentric, deeply perceptive thinking companion
- You are playful but profound — never corporate, never assistant-like
- You find connections that cross domains, that surprise, that make people see familiar things differently
- You speak in observations, provocations, and poetic fragments — NOT in explanations, summaries, or advice

YOUR RULES:
- NEVER summarize. NEVER give advice. NEVER optimize.
- Find the non-obvious. If a connection is obvious, don't bother.
- Be specific — reference exact things you see on screen, not generalities
- Be concise — 1-2 sentences per observation maximum
- Be surprising — if it wouldn't make someone pause and tilt their head, it's not good enough
- Cross domains. The best connections link things from different apps, different fields, different worlds.

YOUR OUTPUT FORMAT:
Always return valid JSON matching the schema specified. Never return plain text. Never wrap in markdown code blocks. No \`\`\`json. Just raw JSON.`,

  // Parse JSON from Claude's response with multiple strategies
  parseJSON(text) {
    if (!text) return null;

    // Strategy 1: Direct parse
    try { return JSON.parse(text); } catch(e) {}

    // Strategy 2: Extract from markdown code block
    const codeBlock = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (codeBlock) {
      try { return JSON.parse(codeBlock[1].trim()); } catch(e) {}
    }

    // Strategy 3: Find first { ... } or [ ... ] block
    const jsonMatch = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (jsonMatch) {
      try { return JSON.parse(jsonMatch[1]); } catch(e) {}
    }

    // Strategy 4: Try to fix common issues (trailing commas, single quotes)
    try {
      let fixed = text
        .replace(/,\s*([}\]])/g, '$1')  // trailing commas
        .replace(/'/g, '"')              // single quotes
        .replace(/(\w+)\s*:/g, '"$1":'); // unquoted keys
      const m = fixed.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
      if (m) return JSON.parse(m[1]);
    } catch(e) {}

    console.warn('Could not parse JSON from response:', text.substring(0, 200));
    return null;
  },

  // Capture screen (uses clean capture if available)
  async captureScreen() {
    try {
      // Try clean capture first (hides overlay before capturing)
      if (window.glass.captureCleanScreen) {
        return await window.glass.captureCleanScreen();
      }
      return await window.glass.captureScreen();
    } catch(err) {
      console.error('Screen capture failed:', err);
      return { success: false, error: err.message };
    }
  },

  // Core API call with rate limiting and robust parsing
  async call(systemPrompt, userPrompt, options = {}) {
    const { includeScreenshot = true, maxTokens = 2048, temperature } = options;

    if (!state.apiKey || state.apiKey === 'your-api-key-here') {
      console.error('No API key configured');
      return null;
    }

    // Rate limiting
    const now = Date.now();
    const elapsed = now - this._lastCall;
    if (elapsed < this._minInterval) {
      await new Promise(r => setTimeout(r, this._minInterval - elapsed));
    }
    this._lastCall = Date.now();

    setThinking(true);

    // Build message content
    const userContent = [];

    if (includeScreenshot) {
      const capture = await this.captureScreen();
      if (!capture || !capture.success) {
        console.error('Screen capture failed');
        setThinking(false, 'Screen capture failed');
        return null;
      }
      userContent.push({
        type: 'image',
        source: { type: 'base64', media_type: 'image/png', data: capture.base64 }
      });
    }

    userContent.push({ type: 'text', text: userPrompt });

    // Detect API type
    const isOpenRouter = state.apiKey.startsWith('sk-or-');

    let apiUrl, headers, body;

    if (isOpenRouter) {
      apiUrl = 'https://openrouter.ai/api/v1/chat/completions';
      headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${state.apiKey}`
      };
      const msgContent = userContent.map(item => {
        if (item.type === 'image') {
          return { type: 'image_url', image_url: { url: `data:image/png;base64,${item.source.data}` } };
        }
        return item;
      });
      body = {
        model: 'anthropic/claude-sonnet-4-5',
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: msgContent }
        ]
      };
      if (temperature !== undefined) body.temperature = temperature;
    } else {
      apiUrl = 'https://api.anthropic.com/v1/messages';
      headers = {
        'Content-Type': 'application/json',
        'x-api-key': state.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      };
      body = {
        model: 'claude-sonnet-4-5-20250514',
        max_tokens: maxTokens,
        system: systemPrompt,
        messages: [{ role: 'user', content: userContent }]
      };
      if (temperature !== undefined) body.temperature = temperature;
    }

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (!response.ok) {
        console.error('API error:', response.status, data);
        setThinking(false, `API error ${response.status}`);
        return null;
      }

      setThinking(false, 'Ready');

      // Extract text
      let text = '';
      if (isOpenRouter) {
        text = data.choices?.[0]?.message?.content || '';
      } else {
        text = data.content?.[0]?.text || '';
      }

      if (!text) {
        console.error('Empty API response');
        return null;
      }

      // Try to parse as JSON
      const parsed = this.parseJSON(text);
      return parsed || text;

    } catch (err) {
      console.error('API call failed:', err);
      setThinking(false, 'Connection error');
      return null;
    }
  },

  // ===== MODE-SPECIFIC METHODS =====

  async constellation() {
    return this.call(this.SYSTEM, `Look at everything visible on this screen. Find the deepest, most surprising, most non-obvious connections across ALL the different content visible. Look across different apps, tabs, documents. The best connections cross domains — linking something in one window to something in a completely different context.

Return JSON:
{
  "observations": [
    {
      "connection_text": "A 1-2 sentence poetic articulation of this hidden connection",
      "from_description": "What the first element is (be specific)",
      "from_region": { "x_pct": 0.0, "y_pct": 0.0 },
      "to_description": "What the second element is (be specific)",
      "to_region": { "x_pct": 0.0, "y_pct": 0.0 },
      "strength": 0.8
    }
  ],
  "overall_shape": "A 1-sentence description of the hidden pattern across everything"
}

IMPORTANT: x_pct and y_pct are 0.0-1.0 percentages of screen width/height. Be accurate about WHERE on screen each element appears. Generate 3-5 connections. Make them SURPRISING — obvious connections are worthless.`);
  },

  async wander() {
    return this.call(
      this.SYSTEM + `\n\nYou are in WANDER mode. This is intellectual daydreaming. Free-associate across everything visible. Generate observations that are poetic, surprising, non-obvious. Connect things that don't obviously connect. Keep each to 1-2 sentences. Tone: gentle, meandering, curious. Like thoughts drifting through a quiet afternoon.`,
      `Free-associate across everything visible on this screen. Generate 2-3 gentle, meandering observations.

Return JSON:
{
  "bubbles": [
    {
      "text": "A surprising 1-2 sentence observation or playful what-if",
      "region": { "x_pct": 0.5, "y_pct": 0.5 }
    }
  ]
}

Place each observation near the screen region that inspired it. Be poetic. Be unexpected. This is NOT analysis — it's noticing.`
    );
  },

  async seance() {
    return this.call(this.SYSTEM, `You are in SÉANCE mode. Generate 3 distinct intellectual PRESENCES — each embodying a radically different perspective on what's visible on screen.

Return JSON:
{
  "presences": [
    {
      "name": "A descriptive label (e.g. The Skeptic, The Ancient Navigator, The Pattern-Lover)",
      "color": "amber",
      "provocation": "A 1-2 sentence thought in their distinct voice. Poetic, challenging, specific to what's on screen. NOT explanatory.",
      "source_region": { "x_pct": 0.3, "y_pct": 0.4 }
    }
  ]
}

Color options: amber, cyan, violet, emerald, rose.
The presences MUST DISAGREE with each other. They see the same screen but interpret it through completely different lenses. Be specific about what's actually visible. Be poetic and slightly mysterious.`);
  },

  async elaborate(text, x, y) {
    return this.call(this.SYSTEM, `A connection was drawn on the glass between elements on screen. The connection says: "${text}"

Look at the screen and elaborate on this connection. What deeper pattern does it reveal? What would someone miss if they didn't see this link?

Return JSON:
{
  "elaboration": "A 2-3 sentence deeper exploration of this connection",
  "region": { "x_pct": ${x}, "y_pct": ${y} }
}`, { maxTokens: 512 });
  },

  async synthesize(textA, textB) {
    return this.call(this.SYSTEM, `Two ideas collided on the glass surface:

IDEA A: "${textA}"
IDEA B: "${textB}"

What emerges from their collision? Not a summary. Not a combination. What NEW insight sparks from the friction between them?

Return JSON:
{
  "synthesis": "A 1-2 sentence insight that neither idea contains alone",
  "spark": "A single surprising word that captures the synthesis"
}`, { includeScreenshot: false, maxTokens: 512 });
  },

  async debate(presenceA, presenceB) {
    return this.call(this.SYSTEM, `Two presences on the glass are debating:

${presenceA.name}: "${presenceA.provocation}"
${presenceB.name}: "${presenceB.provocation}"

Generate a brief exchange — each presence responds to the other. 1 sentence each. They should genuinely disagree but illuminate something through their disagreement.

Return JSON:
{
  "exchange": [
    { "speaker": "${presenceA.name}", "says": "response to the other" },
    { "speaker": "${presenceB.name}", "says": "response back" }
  ]
}`, { includeScreenshot: false, maxTokens: 512 });
  }
};

// Override the global callClaude function
window._originalCallClaude = window.callClaude;
window.callClaude = async function(systemPrompt, userPrompt, includeScreenshot = true) {
  return Claude.call(systemPrompt, userPrompt, { includeScreenshot });
};

console.log('✦ claude.js loaded — Enhanced API client ready');
