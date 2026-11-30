import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CheckCircle2, FileText, HeartPulse, Languages, LockKeyhole, Mic2, Plus, Search, ShieldCheck, Speaker, Stethoscope, X } from 'lucide-react'
import './App.css'
import { deleteVisit, loadVisits, saveVisit, type ConversationTurn, type Visit } from './lib/localStore'

const languages = [
  { code: 'or', apiCode: 'od-IN', name: 'Odia', native: 'ଓଡ଼ିଆ', voice: 'or-IN' },
  { code: 'hi', apiCode: 'hi-IN', name: 'Hindi', native: 'हिन्दी', voice: 'hi-IN' },
  { code: 'bn', apiCode: 'bn-IN', name: 'Bengali', native: 'বাংলা', voice: 'bn-IN' },
  { code: 'te', apiCode: 'te-IN', name: 'Telugu', native: 'తెలుగు', voice: 'te-IN' },
  { code: 'ta', apiCode: 'ta-IN', name: 'Tamil', native: 'தமிழ்', voice: 'ta-IN' },
  { code: 'en', apiCode: 'en-IN', name: 'English', native: 'English', voice: 'en-IN' },
  { code: 'gu', apiCode: 'gu-IN', name: 'Gujarati', native: 'ગુજરાતી', voice: 'gu-IN' },
  { code: 'kn', apiCode: 'kn-IN', name: 'Kannada', native: 'ಕನ್ನಡ', voice: 'kn-IN' },
  { code: 'ml', apiCode: 'ml-IN', name: 'Malayalam', native: 'മലയാളം', voice: 'ml-IN' },
  { code: 'mr', apiCode: 'mr-IN', name: 'Marathi', native: 'मराठी', voice: 'mr-IN' },
  { code: 'pa', apiCode: 'pa-IN', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', voice: 'pa-IN' },
]

const prompts: Record<string, string[]> = {
  or: ['ନମସ୍କାର! ଆପଣଙ୍କ ନାମ କିମ୍ବା ରୋଗୀ ID କୁହନ୍ତୁ।', 'ଆପଣଙ୍କୁ କ’ଣ ଅସୁବିଧା ହେଉଛି?', 'ପୁରୁଣା ରୋଗ, ଔଷଧ କିମ୍ବା ଆଲର୍ଜି ଅଛି କି?'],
  hi: ['नमस्कार! अपना नाम या मरीज़ ID बताइए।', 'आपको क्या तकलीफ़ हो रही है?', 'कोई पुरानी बीमारी, दवा या एलर्जी है?'],
  bn: ['নমস্কার! আপনার নাম বা রোগীর ID বলুন।', 'আপনার কী সমস্যা হচ্ছে?', 'পুরনো অসুখ, ওষুধ বা অ্যালার্জি আছে?'],
  te: ['నమస్కారం! మీ పేరు లేదా పేషెంట్ ID చెప్పండి.', 'మీకు ఏమి ఇబ్బందిగా ఉంది?', 'పాత అనారోగ్యం, మందులు లేదా అలర్జీలు ఉన్నాయా?'],
  ta: ['வணக்கம்! உங்கள் பெயர் அல்லது நோயாளர் ID சொல்லுங்கள்.', 'உங்களுக்கு என்ன உடல்நலப் பிரச்சனை?', 'முந்தைய நோய், மருந்து அல்லது ஒவ்வாமை உள்ளதா?'],
  en: ['Namaskar! Please say your name or patient ID.', 'What health problem are you experiencing?', 'Any past conditions, medicines, or allergies?'],
  gu: ['નમસ્તે! તમારું નામ અથવા દર્દી ID કહો.', 'તમને શું તકલીફ થઈ રહી છે?', 'કોઈ જૂની બીમારી, દવા કે એલર્જી છે?'],
  kn: ['ನಮಸ್ಕಾರ! ನಿಮ್ಮ ಹೆಸರು ಅಥವಾ ರೋಗಿಯ ID ಹೇಳಿ.', 'ನಿಮಗೆ ಏನು ತೊಂದರೆಯಾಗುತ್ತಿದೆ?', 'ಹಳೆಯ ಕಾಯಿಲೆ, ಔಷಧಿ ಅಥವಾ ಅಲರ್ಜಿ ಇದೆಯೇ?'],
  ml: ['നമസ്കാരം! നിങ്ങളുടെ പേരോ രോഗിയുടെ ID യോ പറയൂ.', 'നിങ്ങൾക്ക് എന്താണ് ബുദ്ധിമുട്ട്?', 'മുൻപ് ഉണ്ടായ രോഗമോ മരുന്നോ അലർജിയോ ഉണ്ടോ?'],
  mr: ['नमस्कार! आपले नाव किंवा रुग्ण ID सांगा.', 'तुम्हाला काय त्रास होत आहे?', 'पूर्वीचा आजार, औषध किंवा ॲलर्जी आहे का?'],
  pa: ['ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਆਪਣਾ ਨਾਮ ਜਾਂ ਮਰੀਜ਼ ID ਦੱਸੋ।', 'ਤੁਹਾਨੂੰ ਕੀ ਤਕਲੀਫ਼ ਹੋ ਰਹੀ ਹੈ?', 'ਕੋਈ ਪੁਰਾਣੀ ਬਿਮਾਰੀ, ਦਵਾਈ ਜਾਂ ਐਲਰਜੀ ਹੈ?'],
}

const steps = ['Patient', 'Symptoms', 'History', 'Review']
type Screen = 'visit' | 'doctor' | 'translator'
type VoiceState = 'idle' | 'recording' | 'transcribing'
type ApiStatus = 'checking' | 'ready' | 'missing' | 'offline'
type TranslationState = 'idle' | 'waiting' | 'translated' | 'unsupported'

function App() {
  const [screen, setScreen] = useState<Screen>('visit')
  const [step, setStep] = useState(0)
  const [visits, setVisits] = useState<Visit[]>([])
  const [identity, setIdentity] = useState('')
  const [patientName, setPatientName] = useState('')
  const [patientId, setPatientId] = useState('')
  const [language, setLanguage] = useState('or')
  const [showMoreLanguages, setShowMoreLanguages] = useState(false)
  const [symptoms, setSymptoms] = useState('')
  const [historyTranscript, setHistoryTranscript] = useState('')
  const [translation, setTranslation] = useState<{ state: TranslationState; text: string }>({ state: 'idle', text: '' })
  const [translationWarning, setTranslationWarning] = useState('')
  const [consented, setConsented] = useState(false)
  const [voiceConsent, setVoiceConsent] = useState(false)
  const [voiceState, setVoiceState] = useState<VoiceState>('idle')
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking')
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState('')
  const [activeVisitId, setActiveVisitId] = useState<string | null>(null)
  const [doctorNote, setDoctorNote] = useState('')
  const [speaking, setSpeaking] = useState(false)
  const [translatorPatientLanguage, setTranslatorPatientLanguage] = useState('or')
  const [translatorDoctorLanguage, setTranslatorDoctorLanguage] = useState('en')
  const [translatorSpeaker, setTranslatorSpeaker] = useState<'patient' | 'doctor'>('doctor')
  const [translatorVisitId, setTranslatorVisitId] = useState<string | null>(null)
  const [translatorTurns, setTranslatorTurns] = useState<ConversationTurn[]>([])
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const stopTimerRef = useRef<number | null>(null)

  useEffect(() => {
    loadVisits().then(setVisits).catch(() => setToast('Encrypted local storage is unavailable in this browser.'))
    fetch('/api/health').then(async (response) => {
      if (!response.ok) throw new Error('API unavailable')
      const health = await response.json() as { keySet?: boolean }
      setApiStatus(health.keySet ? 'ready' : 'missing')
    }).catch(() => setApiStatus('offline'))
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 5000)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => () => {
    if (stopTimerRef.current) window.clearTimeout(stopTimerRef.current)
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
    streamRef.current?.getTracks().forEach((track) => track.stop())
    window.speechSynthesis?.cancel()
  }, [])

  const matchingPatient = useMemo(() => {
    const query = identity.trim().toLowerCase()
    if (!query) return undefined
    return visits.find((visit) => visit.patientId.toLowerCase() === query || visit.patientName.toLowerCase() === query)
  }, [identity, visits])
  const activeVisit = visits.find((visit) => visit.id === activeVisitId)
  const activePatientId = activeVisit?.patientId
  const patientHistory = useMemo(() => activePatientId
    ? visits.filter((visit) => visit.patientId === activePatientId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [], [activePatientId, visits])
  const patientCount = useMemo(() => new Set(visits.map((visit) => visit.patientId)).size, [visits])
  const filteredVisits = useMemo(() => {
    const query = search.toLowerCase().trim()
    return query ? visits.filter((visit) => `${visit.patientName} ${visit.patientId}`.toLowerCase().includes(query)) : visits
  }, [search, visits])

  function selectVisit(visit: Visit) {
    setDoctorNote(visit.doctorNotes ?? '')
    setActiveVisitId(visit.id)
  }

  async function applyTranscript(result: { transcript: string; languageCode?: string | null; translation?: string; translationWarning?: string }, captured?: { translator: boolean; speaker: 'patient' | 'doctor'; target: string }) {
    if (captured?.translator) {
      const from = captured.speaker === 'patient' ? translatorPatientLanguage : translatorDoctorLanguage
      const detectedPrefix = result.languageCode?.split('-')[0]?.toLowerCase()
      const detected = languages.find((item) => item.apiCode.toLowerCase().startsWith(`${detectedPrefix}-`))
      const sourceLanguage = detected?.code ?? from
      const turn: ConversationTurn = { id: crypto.randomUUID(), speaker: captured.speaker, sourceLanguage, targetLanguage: captured.target, originalText: result.transcript, translatedText: result.translation || '', createdAt: new Date().toISOString() }
      const updatedTurns = [...translatorTurns, turn]
      setTranslatorTurns(updatedTurns)
      const linkedVisit = visits.find((visit) => visit.id === translatorVisitId)
      if (linkedVisit) {
        const updatedVisit = { ...linkedVisit, conversationTurns: updatedTurns }
        try {
          await saveVisit(updatedVisit)
          setVisits((current) => current.map((visit) => visit.id === updatedVisit.id ? updatedVisit : visit))
        } catch { setToast('Turn captured, but could not save it to local history.') }
      }
      setTranslatorSpeaker(captured.speaker === 'patient' ? 'doctor' : 'patient')
      if (result.translationWarning) setToast(result.translationWarning)
      else setToast('Translated turn added. You can play it aloud.')
      return
    }
    const detectedPrefix = result.languageCode?.split('-')[0]?.toLowerCase()
    const normalizedPrefix = detectedPrefix === 'od' ? 'or' : detectedPrefix
    const detectedLanguage = languages.find((item) => item.code === normalizedPrefix)
    if (detectedLanguage) setLanguage(detectedLanguage.code)
    if (step === 0) setIdentity(result.transcript)
    if (step === 1) {
      setSymptoms(result.transcript)
      setTranslation({ state: result.translation ? 'translated' : 'unsupported', text: result.translation || '' })
      setTranslationWarning(result.translationWarning || '')
    }
    if (step === 2) setHistoryTranscript((previous) => previous ? `${previous}\n${result.transcript}` : result.transcript)
  }

  function stopRecording() {
    if (stopTimerRef.current) window.clearTimeout(stopTimerRef.current)
    stopTimerRef.current = null
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
  }

  async function startRecording() {
    if (apiStatus === 'missing') return setToast('Sarvam API key not set. Add SARVAM_API_KEY to .env to enable voice input.')
    if (apiStatus !== 'ready') return setToast('Sarvam is not available yet. Check the server and try again.')
    if (!voiceConsent) return setToast('Please confirm permission to send this recording to Sarvam first.')
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return setToast('Audio recording is not supported in this browser. Try Chrome or Edge.')
    const translatorCapture = screen === 'translator'
    const capturedSpeaker = translatorSpeaker
    const targetLanguage = capturedSpeaker === 'patient' ? translatorDoctorLanguage : translatorPatientLanguage
    const targetApiCode = languages.find((item) => item.code === targetLanguage)?.apiCode || 'en-IN'
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []
      const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((type) => MediaRecorder.isTypeSupported(type))
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      recorderRef.current = recorder
      recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data) }
      recorder.onerror = () => {
        stream.getTracks().forEach((track) => track.stop())
        setVoiceState('idle')
        setToast('The recording had a problem. Please try again.')
      }
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop())
        streamRef.current = null
        setVoiceState('transcribing')
        const type = recorder.mimeType || 'audio/webm'
        const extension = type.includes('mp4') ? 'mp4' : 'webm'
        const audio = new Blob(chunksRef.current, { type })
        chunksRef.current = []
        if (!audio.size) {
          setVoiceState('idle')
          setToast('No audio was captured. Please try again.')
          return
        }
        const form = new FormData()
        form.append('audio', audio, `patient-voice.${extension}`)
        if (translatorCapture) form.append('targetLanguage', targetApiCode)
        try {
          const response = await fetch('/api/transcribe', { method: 'POST', body: form })
          const result = await response.json() as { transcript?: string; languageCode?: string; translation?: string; translationWarning?: string; error?: string }
          if (!response.ok) throw new Error(result.error || 'Speech recognition failed.')
          await applyTranscript({ transcript: result.transcript || '', languageCode: result.languageCode, translation: result.translation, translationWarning: result.translationWarning }, { translator: translatorCapture, speaker: capturedSpeaker, target: targetLanguage })
          if (!translatorCapture) setToast('Voice captured. Review the transcript before saving.')
        } catch (error) {
          setToast(error instanceof Error ? error.message : 'Voice recognition failed. Please try again.')
        } finally {
          setVoiceState('idle')
        }
      }
      recorder.start(250)
      setVoiceState('recording')
      stopTimerRef.current = window.setTimeout(() => {
        setToast('25-second voice limit reached. Transcribing now…')
        stopRecording()
      }, 25000)
    } catch {
      setVoiceState('idle')
      setToast('Microphone access was denied or unavailable. Allow microphone access and try again.')
    }
  }

  function toggleRecording() {
    if (voiceState === 'recording') stopRecording()
    else if (voiceState === 'idle') void startRecording()
  }

  async function translateSymptoms() {
    if (!symptoms.trim()) return
    if (apiStatus !== 'ready') return setToast(apiStatus === 'missing' ? 'Sarvam API key not set. Add SARVAM_API_KEY to .env.' : 'Translation service is unavailable.')
    setTranslation({ state: 'waiting', text: '' })
    setTranslationWarning('')
    try {
      const response = await fetch('/api/translate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: symptoms }) })
      const result = await response.json() as { translatedText?: string; error?: string }
      if (!response.ok) throw new Error(result.error || 'Translation failed.')
      setTranslation({ state: 'translated', text: result.translatedText || '' })
    } catch (error) {
      setTranslation({ state: 'unsupported', text: '' })
      setTranslationWarning(error instanceof Error ? error.message : 'Translation unavailable. The original is kept.')
    }
  }

  function speakRegionalText(text: string, languageCode: string) {
    const engine = window.speechSynthesis
    if (!engine) return setToast('Speech playback is not available in this browser.')
    if (speaking) { engine.cancel(); setSpeaking(false); return }
    const selected = languages.find((item) => item.code === languageCode) ?? languages[0]
    const voices = engine.getVoices()
    const voice = voices.find((item) => item.lang.toLowerCase() === selected.voice.toLowerCase())
      ?? voices.find((item) => item.lang.toLowerCase().startsWith(`${selected.code}-`))
    if (voices.length > 0 && !voice) return setToast(`No ${selected.name} speech voice is installed on this device.`)
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = selected.voice
    if (voice) utterance.voice = voice
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => { setSpeaking(false); setToast('Speech playback could not start. Check device voice settings.') }
    engine.speak(utterance)
    setSpeaking(true)
  }

  function hearPrompt() { speakRegionalText(prompts[language][Math.min(step, 2)], language) }

  function continueIntake() {
    if (step === 0) {
      if (!identity.trim()) return setToast('Say or enter the patient name or ID first.')
      if (matchingPatient) {
        setPatientName(matchingPatient.patientName)
        setPatientId(matchingPatient.patientId)
        setLanguage(matchingPatient.originalLanguage)
        setHistoryTranscript(matchingPatient.historyTranscript ?? '')
      } else {
        setPatientName(identity.trim())
        setPatientId('')
        setHistoryTranscript('')
      }
      setStep(1)
      return
    }
    if (step === 1) {
      if (!symptoms.trim()) return setToast('Ask how they are feeling, or continue to add history.')
      setStep(2)
      return
    }
    if (step === 2) setStep(3)
  }

  function backStep() { if (step > 0) setStep(step - 1) }

  async function commitVisit() {
    if (!consented) return setToast('Ask the patient to confirm before saving this visit.')
    const finalName = patientName.trim() || identity.trim()
    const finalId = patientId || `SV-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`
    if (!window.confirm(`Confirm for ${finalName} (${finalId}):\n\n${symptoms}\n\nEnglish: ${translation.text || 'No translation available; original is kept.'}\n\nSave encrypted on this device?`)) return
    setBusy(true)
    const visit: Visit = {
      id: crypto.randomUUID(), patientName: finalName, patientId: finalId, age: '', location: '', originalLanguage: language,
      originalSymptoms: symptoms.trim(), historyTranscript: historyTranscript.trim(), englishTranslation: translation.text,
      translationKind: translation.state, conditions: '', medications: '', allergies: '', surgeries: '', priorDiagnoses: '', reports: '',
      doctorDiagnosis: '', doctorNotes: '', confirmedByPatient: true, createdAt: new Date().toISOString(),
    }
    try {
      await saveVisit(visit)
      setVisits((current) => [visit, ...current])
      setTranslatorVisitId(visit.id)
      setTranslatorPatientLanguage(visit.originalLanguage)
      setTranslatorDoctorLanguage('en')
      setTranslatorTurns([])
      setTranslatorSpeaker('doctor')
      setScreen('translator')
      setStep(0); setIdentity(''); setPatientName(''); setPatientId(''); setSymptoms(''); setHistoryTranscript('')
      setTranslation({ state: 'idle', text: '' }); setTranslationWarning(''); setConsented(false); setVoiceConsent(false)
      setToast('Visit saved encrypted on this device.')
    } catch { setToast('Encrypted save failed. No unencrypted copy was created.') }
    finally { setBusy(false) }
  }

  function openTranslator(visit?: Visit) {
    const linked = visit ?? activeVisit ?? visits[0]
    setTranslatorVisitId(linked?.id ?? null)
    setTranslatorPatientLanguage(linked?.originalLanguage ?? language)
    setTranslatorDoctorLanguage('en')
    setTranslatorTurns(linked?.conversationTurns ?? [])
    setTranslatorSpeaker('doctor')
    setVoiceConsent(false)
    setScreen('translator')
  }

  async function loadDemoPatient() {
    const existing = visits.find((visit) => visit.isDemo)
    if (existing) { selectVisit(existing); return }
    const demo: Visit = {
      id: crypto.randomUUID(), patientName: 'Mohini Das', patientId: 'DEMO-OD-001', age: '68', location: 'Cuttack, Odisha', originalLanguage: 'or',
      originalSymptoms: 'ମୋର ମୁଣ୍ଡ ବୁଲାଉଛି ଏବଂ ଦୁର୍ବଳ ଲାଗୁଛି।', historyTranscript: 'ଦୀର୍ଘ ଦିନରୁ ରକ୍ତଚାପ ଅଛି।', englishTranslation: 'I feel dizzy and weak.', translationKind: 'translated',
      conditions: 'Hypertension', medications: 'Amlodipine 5 mg once daily (patient-reported)', allergies: 'None reported', surgeries: 'None reported', priorDiagnoses: 'Hypertension (doctor-confirmed)', reports: 'Blood pressure follow-up advised',
      doctorDiagnosis: '', doctorNotes: '', confirmedByPatient: true, createdAt: new Date().toISOString(), isDemo: true,
    }
    try { await saveVisit(demo); setVisits((current) => [demo, ...current]); selectVisit(demo); setToast('Sample patient saved locally for this demo.') }
    catch { setToast('Could not save demo patient to encrypted local storage.') }
  }

  async function saveDoctorReview() {
    if (!activeVisit) return
    let doctorDiagnosisTranslation = ''
    let translationFailed = false
    if (doctorNote.trim() && apiStatus === 'ready') {
      try {
        const targetLanguage = languages.find((item) => item.code === activeVisit.originalLanguage)?.apiCode || 'od-IN'
        const response = await fetch('/api/translate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: doctorNote.trim(), targetLanguage }) })
        const result = await response.json() as { translatedText?: string; error?: string }
        if (!response.ok) throw new Error(result.error || 'Translation failed')
        doctorDiagnosisTranslation = result.translatedText || ''
      } catch { translationFailed = true }
    } else if (doctorNote.trim()) translationFailed = true
    const updated = { ...activeVisit, doctorDiagnosis: doctorNote.trim(), doctorNotes: doctorNote.trim(), doctorDiagnosisTranslation, doctorTranslationLanguage: activeVisit.originalLanguage, reviewedAt: new Date().toISOString() }
    try {
      await saveVisit(updated)
      setVisits((current) => current.map((visit) => visit.id === updated.id ? updated : visit))
      setToast(translationFailed ? 'Doctor review saved. Patient-language translation is unavailable; try again when Sarvam is ready.' : doctorDiagnosisTranslation ? 'Doctor review and patient-language translation saved locally.' : 'Doctor review saved locally.')
    } catch { setToast('Could not save the doctor review.') }
  }

  async function translateDoctorReview(visit: Visit) {
    if (!visit.doctorDiagnosis.trim()) return
    if (apiStatus !== 'ready') return setToast(apiStatus === 'missing' ? 'Sarvam API key not set. Add SARVAM_API_KEY to translate this review.' : 'Translation service is unavailable.')
    try {
      const targetLanguage = languages.find((item) => item.code === visit.originalLanguage)?.apiCode || 'od-IN'
      const response = await fetch('/api/translate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: visit.doctorDiagnosis, targetLanguage }) })
      const result = await response.json() as { translatedText?: string; error?: string }
      if (!response.ok) throw new Error(result.error || 'Translation failed')
      const updated = { ...visit, doctorDiagnosisTranslation: result.translatedText || '', doctorTranslationLanguage: visit.originalLanguage }
      await saveVisit(updated)
      setVisits((current) => current.map((item) => item.id === updated.id ? updated : item))
      setToast('Doctor review translated into the patient’s language and saved locally.')
    } catch (error) { setToast(error instanceof Error ? error.message : 'Could not translate the doctor review.') }
  }

  async function remove(visit: Visit) {
    if (!window.confirm(`Delete ${visit.patientName}’s visit from this device?`)) return
    await deleteVisit(visit.id)
    setVisits((current) => current.filter((item) => item.id !== visit.id))
    setActiveVisitId(null)
  }

  const statusLabel = apiStatus === 'ready' ? 'Sarvam ready' : apiStatus === 'missing' ? 'Sarvam key not set' : apiStatus === 'checking' ? 'Checking voice service…' : 'Voice service offline'

  return <div className="simple-app">
    <header className="simple-header">
      <button className="simple-brand" onClick={() => { setScreen('visit'); setStep(0) }}><span className="simple-logo"><HeartPulse size={21}/></span><span>Swasthya <b>Voice</b></span></button>
      <div className="header-actions"><span className="local-badge"><LockKeyhole size={13}/> Local records</span><button className="records-link" onClick={() => screen === 'visit' ? openTranslator() : setScreen('visit')}>{screen === 'visit' ? 'Live translator' : 'Patient intake'}</button><button className="records-link" onClick={() => { setScreen('doctor'); setActiveVisitId(null) }}>Doctor demo</button></div>
    </header>

    {screen === 'visit' ? <main className="conversation-wrap">
      <div className="welcome-line"><span className="welcome-dot"/> ODISHA · PATIENT VISIT</div>
      <h1>Let’s talk about<br className="mobile-only"/> your health.</h1>
      <p className="welcome-sub">Speak in your own words. We’ll keep the original for the doctor.</p>
      <div className={`voice-service-status ${apiStatus}`}><span className="status-dot"/>{statusLabel}</div>
      <div className="step-dots" aria-label={`Step ${step + 1} of 4`}>{steps.map((label, index) => <div key={label} className={index === step ? 'step-dot current' : index < step ? 'step-dot done' : 'step-dot'}><span>{index + 1}</span>{index === step && <b>{label}</b>}</div>)}</div>

      <section className="conversation-card">
        <div className="question-top"><span className="question-count">{step === 3 ? 'ONE LAST LOOK' : `QUESTION ${step + 1} OF 3`}</span>{step < 3 && <button className="speaker-button" onClick={hearPrompt} aria-label="Read question aloud"><Speaker size={18}/><span>Hear</span></button>}</div>
        <h2>{step === 0 ? 'Who is speaking with us?' : step === 1 ? 'How are you feeling?' : step === 2 ? 'Anything else the doctor should know?' : 'Does this sound right?'}</h2>
        <p className="spoken-prompt">{step === 3 ? 'Review the patient’s words and translation before saving.' : prompts[language][Math.min(step, 2)]}</p>

        {step === 0 && <div className="capture-area"><label htmlFor="identity">Patient name or ID <span className="reported-label">Voice first</span></label><input id="identity" value={identity} onChange={(event) => setIdentity(event.target.value)} placeholder="Tap the microphone and say the name or ID" autoComplete="off" />{matchingPatient && <><div className="profile-found"><CheckCircle2 size={15}/><span>Welcome back, {matchingPatient.patientName}. Existing history is ready.</span></div><div className="patient-past-visits"><h3>Your past visits · saved on this device</h3>{visits.filter((visit) => visit.patientId === matchingPatient.patientId).map((visit) => <article key={visit.id}><span>{new Date(visit.createdAt).toLocaleDateString('en-IN')} · patient-reported</span><p>{visit.originalSymptoms || 'Symptoms not recorded.'}</p>{visit.englishTranslation && <small>{visit.englishTranslation}</small>}{visit.doctorDiagnosis && <div className="patient-past-diagnosis"><b>Doctor-confirmed:</b> {visit.doctorDiagnosis}</div>}{visit.doctorDiagnosis && visit.doctorDiagnosisTranslation && visit.doctorTranslationLanguage === visit.originalLanguage && <div className="patient-note-translation"><b>Doctor’s note · {languages.find((item) => item.code === visit.originalLanguage)?.name}</b>{visit.doctorDiagnosisTranslation}</div>}{visit.doctorDiagnosis && (!visit.doctorDiagnosisTranslation || visit.doctorTranslationLanguage !== visit.originalLanguage) && <button className="listen-text" onClick={() => void translateDoctorReview(visit)}>Translate doctor review to {languages.find((item) => item.code === visit.originalLanguage)?.name}</button>}</article>)}</div></>}<div className="field-note">New patient? Say their name. A local patient ID is created when saved.</div></div>}

        {step === 1 && <div className="capture-area"><div className="capture-label-row"><label htmlFor="symptoms">Patient’s words <span className="reported-label">Patient-reported</span></label>{symptoms.trim() && <button className="listen-text" onClick={() => speakRegionalText(symptoms, language)}><Speaker size={14}/>{speaking ? 'Stop' : 'Hear original'}</button>}</div><textarea id="symptoms" value={symptoms} onChange={(event) => { setSymptoms(event.target.value); setTranslation({ state: 'idle', text: '' }) }} placeholder="Tap the microphone and describe the health problem…" rows={4}/>{symptoms.trim() && <div className="translation-result"><div className="translation-label"><Languages size={14}/> English for the doctor <span>{translation.state === 'translated' ? 'SARVAM' : ''}</span></div><p>{translation.state === 'waiting' ? 'Translating…' : translation.text || translationWarning || 'Translation not available. Original words are kept; do not guess.'}</p>{translation.state !== 'translated' && <button className="listen-text" onClick={() => void translateSymptoms()}>Translate for doctor</button>}</div>}</div>}

        {step === 2 && <div className="capture-area"><label htmlFor="history">Conditions, medicines, allergies, or past visits</label><textarea id="history" value={historyTranscript} onChange={(event) => setHistoryTranscript(event.target.value)} placeholder="Speak anything important, or leave blank…" rows={4}/>{matchingPatient && <div className="field-note history-note"><CheckCircle2 size={13}/> Existing history was filled from this device. Add new details by voice.</div>}</div>}

        {step === 3 && <div className="review-summary"><div className="review-person"><div className="person-avatar">{(patientName || identity || '?').slice(0,1).toUpperCase()}</div><div><strong>{patientName || identity}</strong><span>{patientId || 'New local patient ID created on save'}</span></div></div><div className="review-chunk"><span>PATIENT-REPORTED · {languages.find((item) => item.code === language)?.name.toUpperCase()}</span><p>{symptoms || 'No symptoms recorded.'}</p>{symptoms && <button className="listen-text" onClick={() => speakRegionalText(symptoms, language)}><Speaker size={14}/>{speaking ? 'Stop' : 'Hear original'}</button>}</div>{translation.text && <div className="review-chunk english-chunk"><span>ENGLISH TRANSLATION · SARVAM</span><p>{translation.text}</p></div>}{historyTranscript && <div className="review-chunk"><span>MEDICAL HISTORY · PATIENT-REPORTED</span><p>{historyTranscript}</p><button className="listen-text" onClick={() => speakRegionalText(historyTranscript, language)}><Speaker size={14}/>{speaking ? 'Stop' : 'Hear history'}</button></div>}<label className="review-consent"><input type="checkbox" checked={consented} onChange={(event) => setConsented(event.target.checked)}/><span><b>Patient confirms this visit</b><small>Save the record encrypted in this browser on this device.</small></span></label></div>}

        {step < 3 && <div className="voice-actions">
          <label className="voice-consent"><input type="checkbox" checked={voiceConsent} onChange={(event) => setVoiceConsent(event.target.checked)}/><span>Patient agrees to send this voice clip to Sarvam for transcription and translation.</span></label>
          <button className={`big-voice-button ${voiceState === 'recording' ? 'recording' : ''}`} disabled={voiceState === 'transcribing' || apiStatus === 'checking' || apiStatus === 'offline'} onClick={toggleRecording} aria-live="polite"><span className="mic-orbit">{voiceState === 'recording' ? <span className="recording-square"/> : <Mic2 size={22}/>}</span><span><b>{voiceState === 'recording' ? 'Stop recording' : voiceState === 'transcribing' ? 'Transcribing…' : 'Tap to speak'}</b><small>{voiceState === 'recording' ? 'Speak naturally · tap to finish' : voiceState === 'transcribing' ? 'Keeping the original and translating…' : apiStatus === 'missing' ? 'Sarvam API key not set' : 'Voice input · up to 25 seconds per turn'}</small></span><ArrowRight size={18}/></button>
          <div className="voice-disclosure"><LockKeyhole size={12}/> Audio is sent to Sarvam after consent. Saved patient records stay on this device.</div>
        </div>}

        <div className="conversation-footer">{step > 0 ? <button className="back-step" onClick={backStep}><ArrowLeft size={15}/> Back</button> : <span/>}{step === 3 ? <button className="continue-button" disabled={busy} onClick={() => void commitVisit()}>{busy ? 'Saving…' : 'Confirm & save'} <LockKeyhole size={15}/></button> : <button className="continue-button" onClick={continueIntake}>{step === 0 ? 'Continue' : step === 1 ? 'Next' : 'Continue'} <ArrowRight size={15}/></button>}</div>
      </section>

      <div className="language-bar"><Languages size={15}/><span>Language</span>{languages.slice(0, showMoreLanguages ? languages.length : 6).map((item) => <button key={item.code} className={language === item.code ? 'language-option selected' : 'language-option'} onClick={() => setLanguage(item.code)}>{item.name}</button>)}<button className="language-more" onClick={() => setShowMoreLanguages((visible) => !visible)}>{showMoreLanguages ? '− less' : '+ more'}</button></div>
      <div className="quiet-privacy"><ShieldCheck size={14}/><span>Encrypted local records · no account · no record sync</span></div>
    </main> : screen === 'translator' ? <main className="records-wrap translator-wrap">
      <div className="records-heading"><div><span className="welcome-line"><span className="welcome-dot"/> LIVE VOICE TRANSLATOR</span><h1>Talk it through</h1><p>{visits.find((visit) => visit.id === translatorVisitId) ? `Visit for ${visits.find((visit) => visit.id === translatorVisitId)?.patientName} · turns are saved with local history` : 'Patient and doctor can speak one at a time.'}</p></div><button className="continue-button" onClick={() => setScreen('doctor')}>Doctor history <ArrowRight size={15}/></button></div>
      <section className="translator-panel">
        <div className="translator-languages"><label>Patient speaks<select value={translatorPatientLanguage} onChange={(event) => setTranslatorPatientLanguage(event.target.value)}>{languages.filter((item) => item.code !== 'en').map((item) => <option key={item.code} value={item.code}>{item.name} · {item.native}</option>)}</select></label><ArrowRight size={18}/><label>Doctor speaks<select value={translatorDoctorLanguage} onChange={(event) => setTranslatorDoctorLanguage(event.target.value)}>{languages.filter((item) => ['en','hi'].includes(item.code)).map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label></div>
        <div className="translator-direction"><b>Next: {translatorSpeaker === 'patient' ? 'Patient' : 'Doctor'} speaks</b><span>{languages.find((item) => item.code === (translatorSpeaker === 'patient' ? translatorPatientLanguage : translatorDoctorLanguage))?.name} → {languages.find((item) => item.code === (translatorSpeaker === 'patient' ? translatorDoctorLanguage : translatorPatientLanguage))?.name}</span><button className="skip-button" onClick={() => setTranslatorSpeaker((speaker) => speaker === 'patient' ? 'doctor' : 'patient')}>Switch speaker</button></div>
        <label className="voice-consent translator-consent"><input type="checkbox" checked={voiceConsent} onChange={(event) => setVoiceConsent(event.target.checked)}/><span>Both people agree to send each short voice turn to Sarvam for transcription and translation.</span></label>
        <button className={`big-voice-button ${voiceState === 'recording' ? 'recording' : ''}`} disabled={voiceState === 'transcribing' || apiStatus === 'checking' || apiStatus === 'offline'} onClick={toggleRecording}><span className="mic-orbit">{voiceState === 'recording' ? <span className="recording-square"/> : <Mic2 size={22}/>}</span><span><b>{voiceState === 'recording' ? 'Stop and translate' : voiceState === 'transcribing' ? 'Translating…' : `Record ${translatorSpeaker} turn`}</b><small>Speak naturally · tap to finish · up to 25 seconds</small></span><Languages size={18}/></button>
        <div className="voice-disclosure"><LockKeyhole size={12}/> Turn audio goes to Sarvam after consent. The transcript and translation are stored locally with this visit.</div>
        <div className="conversation-records">{translatorTurns.length ? translatorTurns.map((turn) => <article className="translator-turn" key={turn.id}><div className="turn-meta">{turn.speaker === 'patient' ? 'PATIENT' : 'DOCTOR'} · {languages.find((item) => item.code === turn.sourceLanguage)?.name} → {languages.find((item) => item.code === turn.targetLanguage)?.name}</div><div className="translator-pair"><p>{turn.originalText}</p><button className="listen-text" onClick={() => speakRegionalText(turn.originalText, turn.sourceLanguage)}><Speaker size={14}/>Original</button></div><div className="translator-pair translated-pair"><p>{turn.translatedText || 'Translation unavailable; original kept.'}</p>{turn.translatedText && <button className="listen-text" onClick={() => speakRegionalText(turn.translatedText, turn.targetLanguage)}><Speaker size={14}/>Hear translation</button>}</div></article>) : <div className="translator-empty">No conversation turns yet. Start with the doctor or patient.</div>}</div>
        <div className="conversation-footer"><button className="back-step" onClick={() => setScreen('visit')}><ArrowLeft size={15}/> Patient intake</button><button className="continue-button" onClick={() => setScreen('doctor')}>Finish · doctor history <ArrowRight size={15}/></button></div>
      </section>
    </main> : <main className="records-wrap doctor-dashboard">
      <div className="records-heading"><div><span className="welcome-line"><span className="welcome-dot"/> DEMO DOCTOR WORKSPACE · NO SIGN IN</span><h1>Patient history</h1><p>{visits.length} saved visits · {patientCount} patients · stored on this device</p></div><div className="doctor-heading-actions"><button className="skip-button" onClick={() => openTranslator(activeVisit)}>Live translator</button><div className="search-input"><Search size={15}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find patient name or ID"/></div></div></div>
      <div className="records-content">{activeVisit ? <section className="record-view"><button className="back-step" onClick={() => setActiveVisitId(null)}><ArrowLeft size={15}/> All patients</button><div className="record-patient"><div className="person-avatar">{activeVisit.patientName[0]}</div><div><h2>{activeVisit.patientName} {activeVisit.isDemo && <em className="demo-badge">DEMO</em>}</h2><span>{activeVisit.patientId} · {patientHistory.length} visit{patientHistory.length === 1 ? '' : 's'} · {activeVisit.age ? `${activeVisit.age} · ` : ''}{activeVisit.location}</span></div><button className="delete-record" onClick={() => void remove(activeVisit)}><X size={14}/> Delete visit</button></div>
        <div className="report-box"><span>CURRENT AILMENTS · PATIENT-REPORTED · {languages.find((item) => item.code === activeVisit.originalLanguage)?.name}</span><p>{activeVisit.originalSymptoms || 'No symptom details recorded.'}</p><button className="listen-text" onClick={() => speakRegionalText(activeVisit.originalSymptoms, activeVisit.originalLanguage)}><Speaker size={14}/>{speaking ? 'Stop' : 'Hear original'}</button>{activeVisit.englishTranslation && <small><b>English translation:</b> {activeVisit.englishTranslation}</small>}</div>{activeVisit.historyTranscript && <div className="report-box"><span>PREVIOUS HISTORY · PATIENT-REPORTED</span><p>{activeVisit.historyTranscript}</p><button className="listen-text" onClick={() => speakRegionalText(activeVisit.historyTranscript ?? '', activeVisit.originalLanguage)}><Speaker size={14}/>{speaking ? 'Stop' : 'Hear history'}</button></div>}
        {activeVisit.conversationTurns?.length ? <div className="history-details"><h3>Post-visit conversation · patient and doctor reported</h3>{activeVisit.conversationTurns.map((turn) => <article className="translator-turn" key={turn.id}><div className="turn-meta">{turn.speaker === 'patient' ? 'PATIENT' : 'DOCTOR'} · {languages.find((item) => item.code === turn.sourceLanguage)?.name}</div><p>{turn.originalText}</p><small>{turn.translatedText}</small></article>)}</div> : null}
        {(activeVisit.conditions || activeVisit.medications || activeVisit.allergies || activeVisit.surgeries || activeVisit.priorDiagnoses || activeVisit.reports) && <div className="history-details"><h3>Medical history on file</h3>{[['Conditions', activeVisit.conditions], ['Medications', activeVisit.medications], ['Allergies', activeVisit.allergies], ['Surgeries', activeVisit.surgeries], ['Previous diagnoses', activeVisit.priorDiagnoses], ['Reports', activeVisit.reports]].filter(([, value]) => value).map(([label, value]) => <div className="history-detail" key={label}><b>{label}</b><span>{value}</span></div>)}</div>}
        {patientHistory.length > 1 && <div className="patient-timeline"><h3>Previous visits</h3>{patientHistory.filter((visit) => visit.id !== activeVisit.id).map((visit) => <article className="timeline-visit" key={visit.id}><div className="timeline-date">{new Date(visit.createdAt).toLocaleDateString('en-IN')}</div><div><span>PATIENT-REPORTED · {languages.find((item) => item.code === visit.originalLanguage)?.name}</span><p>{visit.originalSymptoms || 'No symptoms recorded.'}</p>{visit.englishTranslation && <small>{visit.englishTranslation}</small>}{visit.historyTranscript && <p className="timeline-history">History noted: {visit.historyTranscript}</p>}{visit.doctorDiagnosis && <div className="timeline-diagnosis"><Stethoscope size={13}/><b>Doctor-confirmed:</b> {visit.doctorDiagnosis}</div>}{visit.doctorDiagnosis && (visit.doctorDiagnosisTranslation && visit.doctorTranslationLanguage === visit.originalLanguage ? <p className="patient-note-translation"><b>For patient · {languages.find((item) => item.code === visit.originalLanguage)?.name}:</b> {visit.doctorDiagnosisTranslation}</p> : <button className="listen-text" onClick={() => void translateDoctorReview(visit)}>Translate doctor review for patient</button>)}</div></article>)}</div>}
        <div className="doctor-box"><div><Stethoscope size={16}/><span><b>Doctor-confirmed</b><small>Original note saved as written · patient language: {languages.find((item) => item.code === activeVisit.originalLanguage)?.name}</small></span></div><textarea value={doctorNote} onChange={(event) => setDoctorNote(event.target.value)} placeholder="Add diagnosis or doctor notes…" rows={3}/>{activeVisit.doctorDiagnosisTranslation && activeVisit.doctorTranslationLanguage === activeVisit.originalLanguage && <div className="patient-note-translation"><b>Patient-language version · {languages.find((item) => item.code === activeVisit.originalLanguage)?.name}:</b> {activeVisit.doctorDiagnosisTranslation}</div>}<button className="continue-button" onClick={() => void saveDoctorReview()}>Save review + translate <Check size={15}/></button></div></section> : filteredVisits.length ? <div className="visit-list">{filteredVisits.map((visit) => <button className="visit-row" key={visit.id} onClick={() => selectVisit(visit)}><div className="person-avatar small-avatar">{visit.patientName[0]}</div><div className="visit-row-copy"><b>{visit.patientName} {visit.isDemo && <em className="demo-badge">DEMO</em>}</b><span>{visit.patientId} · {new Date(visit.createdAt).toLocaleDateString('en-IN')}</span><p>{visit.originalSymptoms}</p></div><span className={visit.doctorDiagnosis ? 'review-tag complete' : 'review-tag'}>{visit.doctorDiagnosis ? 'Reviewed' : 'Review'}</span><ArrowRight size={16}/></button>)}</div> : <div className="empty-records"><div><FileText size={23}/></div><b>No patient visits saved yet</b><span>Open a sample record to explore the doctor history screen.</span><button className="continue-button" onClick={() => void loadDemoPatient()}><FileText size={15}/> Load demo patient</button><button className="skip-button" onClick={() => setScreen('visit')}><Plus size={15}/> New visit</button></div>}</div>
    </main>}

    {toast && <div className="toast" role="status"><CheckCircle2 size={16}/><span>{toast}</span><button onClick={() => setToast('')} aria-label="Dismiss"><X size={14}/></button></div>}
  </div>
}

export default App
