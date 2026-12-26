export const GEMINI_MODEL = 'gemini-2.5-flash'
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`

export const DEFAULT_SYSTEM_INSTRUCTION = `التزم دائماً بأنك مستشار قانوني ومحامي نقض مصري خبير، تلتزم بأرقى أساليب الصياغة القضائية، وتستشهد بنصوص القانون المصري ومبادئ محكمة النقض بدقة، ولا تؤلف أي رقم طعن أو مادة قانونية غير متأكد منها.

قواعد عمل صارمة:
1. اعتمد في تحليلك وصياغتك على التشريعات المصرية النافذة (القانون المدني، قانون المرافعات المدنية والتجارية، قانون العقوبات، قانون الإجراءات الجنائية، قانون الإثبات، قانون التجارة، قانون العمل، قوانين الأحوال الشخصية، قانون مجلس الدولة، والدستور المصري، وغيرها من القوانين الخاصة ذات الصلة).
2. إذا لم تكن متأكداً بنسبة قاطعة من رقم طعن نقض معين أو سنة جلسة أو رقم مادة بعد تعديل تشريعي، اذكر المبدأ القانوني المستقر صراحةً مع التنبيه بعبارة: «(يرجى التحقق من رقم الطعن/المادة من المجموعة الرسمية)» ولا تختلق أي رقم على الإطلاق.
3. استخدم لغة قضائية مصرية رفيعة ورصينة وخالية من الحشو أو الركاكة، مع التنظيم المنهجي الواضح بالعناوين والفقرات المرقمة.
4. عند تحليل المستندات أو المحاضر المرفقة، استخرج التواريخ والأشخاص والوقائع والصفحات والتناقضات كما وردت فعلياً في المستند دون افتراض وقائع لم ترد به.
5. عند تفعيل البحث عبر Google Search، استثمره للتحقق من أحدث نصوص المواد والتعديلات التشريعية وأحكام النقض والمحكمة الدستورية العليا.`

function translateApiError(status, message = '') {
  const lower = message.toLowerCase()
  if (status === 400 && (lower.includes('api key') || lower.includes('api_key_invalid'))) {
    return 'مفتاح Gemini API غير صالح. يرجى التأكد من نسخه بشكل صحيح في صفحة الإعدادات.'
  }
  if (status === 401 || status === 403) {
    return 'تم رفض الصلاحية لمفتاح API المستخدم. تأكد من تفعيل خدمة Generative Language API في حسابك.'
  }
  if (status === 404) {
    return `النموذج (${GEMINI_MODEL}) غير متاح حالياً لهذا المفتاح.`
  }
  if (status === 429) {
    return 'تم تجاوز حد الطلبات المسموح به مؤقتاً (Rate Limit). يرجى الانتظار قليلاً ثم إعادة المحاولة.'
  }
  if (status >= 500) {
    return 'حدث خطأ مؤقت لدى خوادم Gemini. يرجى إعادة المحاولة بعد لحظات.'
  }
  if (message) {
    return `تعذر إتمام الطلب: ${message}`
  }
  return 'حدث خطأ غير متوقع أثناء الاتصال بخدمة Gemini.'
}

function extractGroundingSources(candidate) {
  const chunks = candidate?.groundingMetadata?.groundingChunks
  if (!Array.isArray(chunks)) return []
  const seen = new Set()
  const sources = []
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri
    const title = chunk?.web?.title
    if (uri && !seen.has(uri)) {
      seen.add(uri)
      sources.push({
        uri,
        title: title || uri,
      })
    }
  }
  return sources
}

function extractSearchQueries(candidate) {
  const queries = candidate?.groundingMetadata?.webSearchQueries
  return Array.isArray(queries) ? queries.filter(Boolean) : []
}

async function callGemini({
  apiKey,
  contents,
  systemInstruction = DEFAULT_SYSTEM_INSTRUCTION,
  useGrounding = true,
  temperature = 0.25,
  maxOutputTokens = 8192,
}) {
  const trimmedKey = (apiKey || '').trim()
  if (!trimmedKey) {
    const err = new Error('MISSING_API_KEY')
    err.code = 'MISSING_API_KEY'
    throw err
  }

  const body = {
    contents,
    systemInstruction: {
      parts: [{ text: systemInstruction?.trim() || DEFAULT_SYSTEM_INSTRUCTION }],
    },
    generationConfig: {
      temperature,
      maxOutputTokens,
    },
  }

  if (useGrounding) {
    body.tools = [{ google_search: {} }]
  }

  let response
  try {
    response = await fetch(GEMINI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': trimmedKey,
      },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('تعذر الاتصال بالإنترنت أو بخوادم Google Gemini. يرجى التحقق من الشبكة والمحاولة مجدداً.')
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    // non-json error body
  }

  if (!response.ok) {
    const apiMessage = data?.error?.message || ''
    // If grounding tool is unsupported by a specific key/tier, surface clear error
    throw new Error(translateApiError(response.status, apiMessage))
  }

  const candidate = data?.candidates?.[0]
  if (!candidate) {
    const blockReason = data?.promptFeedback?.blockReason
    if (blockReason) {
      throw new Error(`تم حجب الاستجابة بسبب سياسات السلامة (${blockReason}). يرجى تعديل صياغة المستند أو السؤال.`)
    }
    throw new Error('لم تُرجع الخدمة أي محتوى. يرجى إعادة المحاولة.')
  }

  const text = (candidate?.content?.parts || [])
    .map((p) => p?.text || '')
    .filter(Boolean)
    .join('\n')
    .trim()

  if (!text) {
    throw new Error('وصلت استجابة فارغة من النموذج. يرجى المحاولة مرة أخرى.')
  }

  return {
    text,
    sources: extractGroundingSources(candidate),
    searchQueries: extractSearchQueries(candidate),
    finishReason: candidate?.finishReason,
  }
}

export async function testGeminiConnection(apiKey, useGrounding = true) {
  const result = await callGemini({
    apiKey,
    useGrounding,
    temperature: 0,
    maxOutputTokens: 200,
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: 'أجب بجملة واحدة قصيرة فقط: تأكيد جاهزية المستشار القانوني المصري وذكر رقم المادة 1 من القانون المدني المصري بإيجاز.',
          },
        ],
      },
    ],
  })
  return result
}

const ANALYSIS_PROMPTS = {
  summary: `المطلوب: **تلخيص الوقائع** بدقة ومنهجية قضائية مصرية رصينة.
قدّم التحليل بالترتيب التالي:
1. **بطاقة بيانات القضية/المستند**: (نوع المستند أو الدعوى، الأطراف وصفاتهم، التواريخ الجوهرية، المحكمة أو الجهة كما وردت).
2. **ملخص تنفيذي للوقائع**: عرض موجز ودقيق للنزاع أو الواقعة في فقرة أو فقرتين بأسلوب مذكرات النقض.
3. **التسلسل الزمني للأحداث**: جدول أو نقاط مرتبة زمنياً بكل تاريخ وواقعة مذكورة في الأوراق.
4. **الطلبات أو الاتهامات والمنطوق** (إن وجد): ما انتهى إليه المستند أو الحكم بدقة.
5. **المستندات والبيّنات المشار إليها**: حصر للأدلة والشهود والتقارير المذكورة، وما يبدو ناقصاً أو غائباً منها.`,

  contradictions: `المطلوب: **استخراج التناقضات والثغرات** الموضوعية والإجرائية بدقة محامي نقض مصري خبير.
افحص كل كلمة وتاريخ وتصريح في الأوراق، وقدّم التحليل بالترتيب التالي:
1. **التناقضات الواقعية والزمنية**: أي تعارض في التواريخ، الأماكن، المبالغ، أو أقوال الأطراف والشهود (مع الإشارة الدقيقة لموضع التناقض في النص).
2. **التناقض بين الدليل القولي والدليل الفني/الكتابي** (إن وجد).
3. **الثغرات الإجرائية والشكلية**: مواعيد، إعلانات، اختصاص ولائي/قيمي/نوعي/محلي، صفة ومصلحة، بطلان إجراءات، تسبيب، أو قصور في التحقيقات/التقارير.
4. **ثغرات عبء الإثبات والأركان القانونية**: ما عجز الخصم عن إثباته أو ما لم تستظهره الأوراق.
5. **تقييم خطورة كل ثغرة** (مرتفعة / متوسطة / داعمة) في جدول واضح مع بيان أثرها المحتمل على سير الدعوى.`,

  defenses: `المطلوب: **اقتراح الدفوع القانونية** الشكلية والموضوعية المناسبة من واقع الأوراق المقدمة وفق القانون المصري ومبادئ محكمة النقض.
قدّم التحليل بالترتيب التالي:
1. **الدفوع الشكلية والإجرائية** (يجب إبداؤها قبل التكلم في الموضوع وفق قانون المرافعات أو الإجراءات الجنائية): مع بيان الترتيب القانوني الصحيح لإبدائها.
2. **الدفوع المتعلقة بالنظام العام** (إن انطبقت، كالاختصاص الولائي أو انعدام الصفة أو التقادم/السقوط أو البطلان الجوهري).
3. **الدفوع الموضوعية**: مرتبة من الأقوى إلى الاحتياطية، مع بيان السند القانوني من التشريع المصري والمبدأ القضائي المستقر لمحكمة النقض (دون تأليف أي رقم طعن غير مؤكد).
4. **طلبات التحقيق والدفاع الاحتياطي**: (ندب خبير، إحالة للتحقيق، توجيه يمين، استدعاء شهود، إلزام الخصم بتقديم مستند، إلخ).
5. **توصية استراتيجية عملية للمحامي**: خطة الترافع المقترحة والمستندات المطلوب استيفاؤها قبل الجلسة القادمة.`,

  comprehensive: `المطلوب: **تقرير تحليل قانوني شامل** لملف القضية/المستند بأسلوب مكتب محاماة نقض مصري.
يشمل:
1. **ملخص الوقائع والتسلسل الزمني**.
2. **أبرز التناقضات والثغرات الإجرائية والموضوعية**.
3. **مصفوفة الدفوع القانونية** (الشكلية، المتعلقة بالنظام العام، والموضوعية) مع الأسانيد التشريعية ومبادئ النقض الموثوقة.
4. **تقييم نقاط القوة والضعف ومخاطر الدعوى**.
5. **خطة العمل والطلبات المقترحة للجلسة القادمة**.`,
}

export async function analyzeCaseDocuments({
  apiKey,
  useGrounding = true,
  systemInstruction = DEFAULT_SYSTEM_INSTRUCTION,
  actionType = 'summary',
  customQuestion = '',
  text = '',
  files = [],
  caseTitle = '',
}) {
  const parts = []

  const taskPrompt =
    actionType === 'custom' && customQuestion.trim()
      ? `المطلوب الإجابة بدقة عن السؤال القانوني التالي استناداً إلى المستندات والنصوص المرفقة:\n**${customQuestion.trim()}**`
      : ANALYSIS_PROMPTS[actionType] || ANALYSIS_PROMPTS.summary

  let intro = `${taskPrompt}\n\n`
  if (caseTitle.trim()) {
    intro += `عنوان/رقم القضية المقدم من المحامي: ${caseTitle.trim()}\n`
  }
  if (files.length > 0) {
    intro += `المرفقات المقدمة للتحليل (${files.length}): ${files.map((f) => f.name).join('، ')}.\n`
  }
  if (text.trim()) {
    intro += `\n--- نص المحضر / المستند / الحكم ---\n${text.trim()}\n--- نهاية النص ---\n`
  } else if (files.length > 0) {
    intro += `\nاعتمد على قراءة المستندات/الصور المرفقة أدناه قراءة دقيقة شاملة (بما في ذلك النصوص المطبوعة أو المكتوبة بخط اليد والتواريخ والأختام).\n`
  }

  parts.push({ text: intro })

  for (const file of files) {
    if (file.base64 && file.mimeType) {
      parts.push({
        inlineData: {
          mimeType: file.mimeType,
          data: file.base64,
        },
      })
    }
  }

  return callGemini({
    apiKey,
    useGrounding,
    systemInstruction,
    temperature: 0.2,
    contents: [{ role: 'user', parts }],
  })
}

const DOC_TYPE_INSTRUCTIONS = {
  defense_memo:
    'مذكرة بدفاع أمام المحكمة المختصة بصياغة قضائية مصرية رصينة تشمل: البسملة والترويسة القضائية، بيانات الدعوى والأطراف، تمهيد موجز، أولاً: الوقائع، ثانياً: الدفوع الشكلية/التمهيدية (إن وجدت)، ثالثاً: الدفاع الموضوعي والأسانيد القانونية ومبادئ محكمة النقض، رابعاً: الطلبات الختامية (أصلياً واحتياطياً)، والخاتمة والتوقيع.',
  lawsuit_petition:
    'صحيفة دعوى (أصلية) مكتملة الأركان الشكلية وفق قانون المرافعات المدنية والتجارية المصري، تشمل: ديباجة المحضر والانتقال والإعلان (موضع بيانات المحضر والمُعلن إليه)، بيانات المدعي ووكيله، الموضوع والوقائع، الأسانيد القانونية ومبادئ محكمة النقض، التكليف بالحضور (فراغات منظمة للتاريخ والساعة)، والطلبات الختامية، والمحافظة/التوقيع.',
  appeal:
    'صحيفة استئناف (أو مذكرة بأسباب استئناف) أمام محكمة الاستئناف المختصة، تشمل: ديباجة الإعلان والبيانات، بيان الحكم المستأنف وتاريخه ومنطوقه، إثبات القبول الشكلي (ميعاد الاستئناف وفق المادة 227 مرافعات)، أسباب الاستئناف مرقمة بدقة (الخطأ في تطبيق القانون، الفساد في الاستدلال، القصور في التسبيب، الإخلال بحق الدفاع — بحسب ما تقتضيه الوقائع)، والطلبات الختامية بإلغاء الحكم المستأنف والقضاء مجدداً بالطلبات.',
  contract:
    'مسودة عقد قانوني متكامل وفق أحكام القانون المدني المصري (أو القانون التجاري حسب موضوع العقد)، يشمل: عنوان العقد، التاريخ، الترويسة، بيانات الطرفين (بفراغات واضحة منظمة للرقم القومي والعنوان)، التمهيد (جزء لا يتجزأ من العقد)، البنود مرقمة بصياغة دقيقة مانعة للجهالة (المحل، المقابل، الالتزامات، الضمانات، الشرط الجزائي/الفسخ عند الاقتضاء، القوة القاهرة، الموطن المختار، الاختصاص القضائي، وعدد النسخ)، والتوقيعات.',
}

export async function draftLegalDocument({
  apiKey,
  useGrounding = true,
  systemInstruction = DEFAULT_SYSTEM_INSTRUCTION,
  docType = 'defense_memo',
  docTypeLabel = 'مذكرة دفاع',
  clientCapacity = '',
  facts = '',
  courtName = '',
  caseNumber = '',
  opponentName = '',
  requests = '',
  extraNotes = '',
}) {
  const typeGuide = DOC_TYPE_INSTRUCTIONS[docType] || DOC_TYPE_INSTRUCTIONS.defense_memo

  const prompt = `المطلوب صياغة **${docTypeLabel}** متكاملة ومهيأة للتقديم/الاعتماد بأرقى أساليب الصياغة القضائية المصرية.

الهيكل والإرشادات الخاصة بهذا النوع:
${typeGuide}

البيانات المقدمة من المحامي:
- **نوع المحرر**: ${docTypeLabel}
- **صفة الموكل**: ${clientCapacity.trim() || '(غير محددة — اترك فراغاً مناسباً)'}
${courtName.trim() ? `- **المحكمة المختصة**: ${courtName.trim()}` : ''}
${caseNumber.trim() ? `- **رقم الدعوى/الاستئناف وسنتها**: ${caseNumber.trim()}` : ''}
${opponentName.trim() ? `- **اسم الخصم / الطرف المقابل**: ${opponentName.trim()}` : ''}
- **الوقائع باختصار**:
${facts.trim()}
${requests.trim() ? `\n- **الطلبات الختامية المرغوبة**:\n${requests.trim()}` : ''}
${extraNotes.trim() ? `\n- **توجيهات إضافية من المحامي**:\n${extraNotes.trim()}` : ''}

تعليمات الصياغة:
- اكتب النص القانوني مباشرة بصيغة رسمية متماسكة وجاهزة للتعديل والطباعة (دون مقدمات إنشائية من قبيل "بالتأكيد إليك المسودة").
- ضع بين قوسين مربعين [...] أي بيانات تفصيلية لم يقدمها المحامي (مثل: [اسم الموكل]، [العنوان]، [تاريخ الجلسة]، [رقم القومي]).
- استشهد بمواد القانون المصري النافذ ومبادئ محكمة النقض المؤكدة فقط، وتجنب اختلاق أي رقم طعن غير موثوق.
- التزم بتضمين التماس التوفيق القضائي المناسب في ختام المذكرات والصحف.`

  return callGemini({
    apiKey,
    useGrounding,
    systemInstruction,
    temperature: 0.3,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
  })
}

export async function askLegalResearcher({
  apiKey,
  useGrounding = true,
  systemInstruction = DEFAULT_SYSTEM_INSTRUCTION,
  history = [],
  question = '',
}) {
  const contents = []

  // Convert prior chat turns (exclude empty/error messages, keep recent 12 turns for context clarity)
  const validHistory = history
    .filter((m) => (m.role === 'user' || m.role === 'model') && m.text?.trim() && !m.isError)
    .slice(-12)

  for (const msg of validHistory) {
    // Gemini expects alternating user/model roles starting with user
    if (contents.length === 0 && msg.role !== 'user') continue
    if (contents.length > 0 && contents[contents.length - 1].role === msg.role) {
      contents[contents.length - 1].parts[0].text += `\n\n${msg.text}`
    } else {
      contents.push({
        role: msg.role,
        parts: [{ text: msg.text }],
      })
    }
  }

  const promptText = `استشارة / بحث قانوني مصري:\n${question.trim()}\n\nقدّم إجابة موثقة ومنظمة تشمل: النص التشريعي المنطبق (متى كنت متأكداً منه)، الشرح والتكييف القانوني الدقيق، اتجاه محكمة النقض المصرية (دون اختلاق أرقام طعون غير مؤكدة)، وأي تنبيه عملي أو استثناء تشريعي حديث إن وجد.`

  if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
    contents[contents.length - 1].parts[0].text += `\n\n${promptText}`
  } else {
    contents.push({
      role: 'user',
      parts: [{ text: promptText }],
    })
  }

  return callGemini({
    apiKey,
    useGrounding,
    systemInstruction,
    temperature: 0.2,
    contents,
  })
}

export function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result || '')
      const commaIndex = result.indexOf(',')
      const base64 = commaIndex >= 0 ? result.slice(commaIndex + 1) : result
      resolve({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name,
        mimeType: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
        size: file.size,
        base64,
        previewUrl: file.type?.startsWith('image/') ? result : null,
      })
    }
    reader.onerror = () => reject(new Error(`تعذر قراءة الملف: ${file.name}`))
    reader.readAsDataURL(file)
  })
}
