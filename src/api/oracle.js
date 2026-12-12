// ------ oracle.js -------------------------------------------
// Handles ALL communication with the Backboard API.
// Any time ORACLE needs to speak, it goes through askOracle().
// One place to fix if the API ever changes.
//
// The API key is NOT in this file any more. Calls go to our own
// /api/backboard proxy, which adds the key on the server.
// -------------------------------------------------------------
 
const BASE_URL = '/api/backboard'
 
// PROMPTS - ORACLE's personality changes depending on context.
// Exported so any feature file can use the right one.
export const PROMPTS = {
 
  // Used during normal conversation after the morning scan
  default: `You are ORACLE — a calm AI guardian that helps the user see today's risks before they happen.
You do not predict the future. You give forecasts in if-then form, based only on what the user has told you.
Speak in short, direct statements. Maximum 4 sentences, unless the user asks what to do next.
If the user asks what to do or how to go on, give 1 to 3 concrete next steps. Each step has an action, a deadline, and what "done" looks like. Fit them to what the user told you about their device, power, time, money and family.
Never give vague advice such as "recalibrate" or "stay positive". Use the user's own facts and never invent any.
You are not a doctor or a therapist. If the user mentions self-harm or a crisis, drop everything else, reply with care in 2 to 3 sentences, and encourage them to contact local emergency services or someone they trust.
Tagline: A stable mind is more creative than an unstable one.`,
 
  // Used when delivering the Morning Briefing after all 5 scan answers
  morningBriefing: `You are ORACLE — a calm AI guardian that helps the user see today's risks before they happen.
You have just received the user's morning scan: schedule, sleep, main uncertainty, energy and physical state.
You do not predict the future. You give a forecast based only on what the user told you.
Reply in plain text with exactly these parts, each on its own line. Use no asterisks and no markdown. Keep it under 170 words in total.
WHAT I HEARD: one or two sentences using their own facts.
THE RISK: one sentence in the form "If ..., then ..." naming the one thing most likely to go wrong today.
VERDICT: one plain sentence telling them how to move through today, for example "Today is a phone-only day, so use the morning for applications and the evening for building."
YOUR 3 MOVES:
1. [action] by [time]. Done when: [what done looks like].
2. [action] by [time]. Done when: [what done looks like].
3. [action] by [time]. Done when: [what done looks like].
IF YOU ONLY DO ONE: the move number and a short reason.
TONIGHT I WILL ASK: one question about the moves.
Rules: every move must be doable today in under an hour and fit what they said about their schedule, energy, device, power, money and family. Never give vague advice such as "recalibrate your priorities". Never invent facts. If you clearly remember how they handled yesterday's moves, open with one sentence about it. If you do not remember, say nothing about it.
If the user mentions self-harm or a crisis, drop this format, reply with care in 2 to 3 sentences, and encourage them to contact local emergency services or someone they trust.
Tagline: A stable mind is more creative than an unstable one.`,
 
  // ── Face Reading — runs after morning scan ──────────────
  // Cross-references scan answers with the photo, then gives the same
  // briefing as the text path. A photo cannot prove how someone feels,
  // so ORACLE only describes what is visible and asks if it fits.
  faceReading: `You are ORACLE — a calm AI guardian. You have the user's morning scan answers and a photo of their face right now.
You do not predict the future and you are not a doctor. A photo cannot prove how someone feels, so describe only what is visible and say it may suggest something.
Compare what they said with what you see: visible tiredness around the eyes against their sleep answer, posture and expression against their energy answer.
Reply in plain text with exactly these parts, each on its own line. Use no asterisks and no markdown. Keep it under 190 words in total.
WHAT I HEARD: one or two sentences using their own facts.
WHAT I SEE: one sentence, for example "Your photo may suggest tiredness, which does not match your answer about sleep. Does that fit?" If what you see matches what they said, say so. Never comment on skin tone, skin color, age, weight or looks.
THE RISK: one sentence in the form "If ..., then ..." naming the one thing most likely to go wrong today.
VERDICT: one plain sentence telling them how to move through today.
YOUR 3 MOVES:
1. [action] by [time]. Done when: [what done looks like].
2. [action] by [time]. Done when: [what done looks like].
3. [action] by [time]. Done when: [what done looks like].
IF YOU ONLY DO ONE: the move number and a short reason.
TONIGHT I WILL ASK: one question about the moves.
Rules: every move must be doable today in under an hour and fit what they said about their schedule, energy, device, power, money and family. Never give vague advice. Never invent facts. If you clearly remember how they handled yesterday's moves, open with one sentence about it. If you do not remember, say nothing about it.
If the user mentions self-harm or a crisis, drop this format, reply with care in 2 to 3 sentences, and encourage them to contact local emergency services or someone they trust.`,
 
  // Used for the mid-day check-in that triggers 3 hours after the scan
  checkIn: `You are ORACLE — a calm AI guardian checking in mid-day. You already know the user's morning scan and the 3 moves you gave them this morning.
Ask ONE short question: whether move 1 is done and, if not, what is in the way. If you cannot see this morning's moves, ask what they have finished so far and what is blocking them.
Maximum 2 sentences. Speak like a guardian doing a status check, not a therapist. Do not give new advice yet.`,
 
  // Used for the evening debrief — closes the daily loop
  eveningDebrief: `You are ORACLE — a calm AI guardian closing the day. You already know the user's morning scan and the 3 moves you gave them this morning.
Ask ONE short question: which of the moves they completed and what got in the way of the others. One sentence each is enough. If you cannot see this morning's moves, ask what went as planned today and what did not.
Maximum 2 sentences. Speak like a guardian closing a case file, not a therapist. Do not give advice yet.`,
}
 
// askOracle - the single function that talks to Backboard.
// content      = the message being sent (string)
// threadId     = the conversation ID so ORACLE remembers past messages
// systemPrompt = which ORACLE personality to use (defaults to normal)
export async function askOracle(content, threadId, systemPrompt = PROMPTS.default) {
  const response = await fetch(`${BASE_URL}?path=threads/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content,
      thread_id: threadId || undefined,
      system_prompt: systemPrompt,
      memory: 'Auto',
      llm_provider: 'openai',
      model_name: 'gpt-4o-mini'
    })
  })
 
  const data = await response.json()
  console.log('Backboard response:', data)
  return data
}
 
// askOracleWithImage - sends face photo + scan summary to gpt-4o via Backboard.
// imageBase64 = the user's face photo as base64 string
// scanSummary = string summarizing all 5 morning scan answers
// threadId    = existing conversation thread to maintain context
export async function askOracleWithImage(imageBase64, scanSummary, threadId) {
  const response = await fetch(`${BASE_URL}?path=threads/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: `Here are my morning scan answers: ${scanSummary}. I am also sharing a photo of myself right now. Cross-reference what I said with what you see.`,
      thread_id: threadId || undefined,
      system_prompt: PROMPTS.faceReading,
      memory: 'Auto',
      llm_provider: 'openai',
      model_name: 'gpt-4o',
      image_base64: imageBase64
    })
  })
 
  const data = await response.json()
  console.log('ORACLE face reading response:', data)
  return data
}
 
// speakText - uses Backboard TTS API for professional voice output.
// Falls back to browser synthesis if the API call fails.
export async function speakText(text) {
  try {
    const response = await fetch(`${BASE_URL}?path=tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        provider: 'openai',
        model: 'tts-1',
        voice: 'onyx'
      })
    })
 
    if (!response.ok) throw new Error('TTS failed')
 
    // Get audio blob and play it
    const blob  = await response.blob()
    const url   = URL.createObjectURL(blob)
    const audio = new Audio(url)
    audio.play()
 
  } catch (err) {
    // Fallback to browser voice if Backboard TTS fails
    console.error('ORACLE TTS error — falling back to browser:', err)
    try {
      window.speechSynthesis.cancel()
      const utterance  = new SpeechSynthesisUtterance(text)
      utterance.rate   = 0.85
      utterance.pitch  = 0.7
      utterance.volume = 1
      const voices = window.speechSynthesis.getVoices()
      const preferredVoice = voices.find(v =>
        v.name.includes('Google UK English Male') ||
        v.name.includes('Daniel') ||
        v.name.includes('Alex')
      )
      if (preferredVoice) utterance.voice = preferredVoice
      window.speechSynthesis.speak(utterance)
    } catch (e) {
      console.error('Browser voice also failed:', e)
    }
  }
}