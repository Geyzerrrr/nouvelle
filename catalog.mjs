export const BOOKING_URL = 'https://klientiks.ru/app2/OOOKLINIKA?utm_source=planer';
export const CLINIC_URL = 'https://nouvelle.clinic';
export const CATALOG_CHECKED = '2026-12-15';
export const GOALS = [
  { id: 'glow', title: 'Свежесть и сияние', detail: 'Отдохнувший вид и мягкий уход', icon: 'sun' },
  { id: 'hydration', title: 'Увлажнение', detail: 'Комфорт и забота о сухой коже', icon: 'drop' },
  { id: 'texture', title: 'Ровная текстура', detail: 'Гладкость и качество кожи', icon: 'layers' },
  { id: 'tone', title: 'Ровный тон', detail: 'Обсудить пигментацию с врачом', icon: 'face' },
  { id: 'firmness', title: 'Упругость', detail: 'План работы с тонусом кожи', icon: 'leaf' },
  { id: 'expression', title: 'Мимические морщины', detail: 'Деликатная коррекция по показаниям', icon: 'smile' },
  { id: 'lips', title: 'Контур губ', detail: 'Обсудить форму и пропорции', icon: 'heart' }
];

// Availability is verified against the clinic price list. Buffers are conservative
// editorial planning defaults, NOT validated clinic protocols or guarantees.
// A single pathway is scheduled: unrelated invasive methods are never stacked.
export const PROCEDURES = [
  {
    id: 'histolab-glow', title: 'Уход «Сияние и тонус»', subtitle: 'Histolab', category: 'care',
    goals: ['glow', 'firmness'], icon: 'sun', injection: false, bufferDays: 7,
    recovery: 'Индивидуально', recoveryDetail: 'Реакцию на состав оценивает специалист. Для подготовки оставлен запас 7 дней.',
    sessions: 1, intervalDays: 0, courseSupported: false,
    description: 'Косметологический уход из меню клиники. Подходит для обсуждения, если хочется уделить внимание свежести кожи.',
    courseNote: 'В плане один уход. Состав и необходимость повторений определяет специалист.',
    source: 'https://nouvelle.clinic/price', evidence: []
  },
  {
    id: 'histolab-hydration', title: 'Уход «Максимум увлажнения»', subtitle: 'Histolab', category: 'care',
    goals: ['hydration', 'glow'], icon: 'drop', injection: false, bufferDays: 7,
    recovery: 'Индивидуально', recoveryDetail: 'Возможна реакция на компоненты ухода. Планер оставляет 7 дней до события.',
    sessions: 1, intervalDays: 0, courseSupported: false,
    description: 'Уход для обсуждения с косметологом при ощущении сухости и недостатка комфорта кожи.',
    courseNote: 'Один уход в предварительном плане. Специалист подберёт состав и домашний уход.',
    source: 'https://nouvelle.clinic/price', evidence: []
  },
  {
    id: 'mandelac', title: 'Миндальный пилинг', subtitle: 'Mediderma Mandelac', category: 'peel',
    goals: ['texture', 'glow', 'tone'], icon: 'layers', injection: false, bufferDays: 21,
    recovery: 'Ориентир: 1–7 дней', recoveryDetail: 'Общий ориентир AAD для поверхностных пилингов. Глубина и реакция на конкретный состав зависят от кожи; покраснение может сохраняться дольше.',
    sessions: 3, intervalDays: 21, courseSupported: true,
    description: 'Поверхностный пилинг для обсуждения при неровной текстуре. Глубину воздействия и показания оценивает врач.',
    courseNote: 'Пример курса: 3 сеанса с интервалом 21 день. Это шаблон календаря; врач может изменить число сеансов и интервалы.',
    source: 'https://nouvelle.clinic/price', evidence: ['https://www.aad.org/public/cosmetic/younger-looking/chemical-peels-faqs']
  },
  {
    id: 'biorevitalization', title: 'Биоревитализация', subtitle: 'Препарат подбирает врач', category: 'injection',
    goals: ['hydration'], icon: 'drop', injection: true, bufferDays: 28,
    recovery: 'Уточняет врач', recoveryDetail: 'Возможны папулы, отёки и синяки. Срок зависит от препарата, техники и индивидуальной реакции; запас в календаре — 28 дней.',
    sessions: 1, intervalDays: 0, courseSupported: false,
    description: 'Инъекционная методика. В клинике есть несколько препаратов; выбор и необходимость процедуры определяет врач на консультации.',
    courseNote: 'Планируется один сеанс для обсуждения. Курс и препарат автоматически не назначаются.',
    source: 'https://nouvelle.clinic/price', evidence: []
  },
  {
    id: 'ipl', title: 'Фотолечение IPL', subtitle: 'Stellar M22', category: 'device',
    goals: ['tone'], icon: 'sun', injection: false, bufferDays: 35,
    recovery: 'Уточняет врач', recoveryDetail: 'Возможны покраснение, отёчность и временное потемнение пигмента. Срок зависит от параметров; плановый запас — 35 дней.',
    sessions: 1, intervalDays: 0, courseSupported: false,
    description: 'Методика для обсуждения пигментации и сосудистых изменений. Врач оценивает фототип, загар и принимаемые препараты.',
    courseNote: 'Один предварительный сеанс. Необходимость курса и интервалы назначает врач.',
    source: 'https://nouvelle.clinic/price', evidence: ['https://lumenis.com/aesthetics/products/stellar-m22/']
  },
  {
    id: 'rf', title: 'Микроигольчатый RF-лифтинг', subtitle: 'ELLISYS Sense', category: 'device',
    goals: ['firmness', 'texture'], icon: 'leaf', injection: true, bufferDays: 56,
    recovery: 'Уточняет врач', recoveryDetail: 'Возможны покраснение, отёк и более длительные реакции. Для RF нет универсального срока. В календаре 56 дней запаса, а изменения кожи могут развиваться несколько месяцев.',
    sessions: 1, intervalDays: 0, courseSupported: false,
    description: 'Аппаратная методика с микроиглами. Подходит только после очной оценки показаний, противопоказаний и рисков.',
    courseNote: 'Один сеанс для обсуждения. Курс не рассчитывается автоматически, результат к дате не гарантируется.',
    source: 'https://nouvelle.clinic/price', evidence: ['https://www.aad.org/public/cosmetic/scars-stretch-marks/microneedling-fade-scars', 'https://www.aad.org/news/statement-on-fda-rf-microneedling-risks']
  },
  {
    id: 'botulinum', title: 'Ботулинотерапия', subtitle: 'По показаниям врача', category: 'injection',
    goals: ['expression'], icon: 'smile', injection: true, bufferDays: 28,
    recovery: 'Следы инъекций: около недели', recoveryDetail: 'По AAD синяки могут сохраняться около недели. Возможны другие реакции и осложнения. Запас 28 дней учитывает время для оценки эффекта; контроль определяет врач.',
    sessions: 1, intervalDays: 0, courseSupported: false,
    description: 'Коррекция активности определённых мышц. Препарат, зоны и дозировку выбирает врач; повторные инъекции планер не назначает.',
    courseNote: 'Один сеанс. Контрольный осмотр и любые изменения — по решению врача.',
    source: 'https://nouvelle.clinic/price', evidence: ['https://www.aad.org/public/cosmetic/wrinkles/botulinum-toxin-faqs']
  },
  {
    id: 'lips', title: 'Контурная пластика губ', subtitle: 'Гиалуроновый филлер', category: 'injection',
    goals: ['lips'], icon: 'heart', injection: true, bufferDays: 42,
    recovery: 'Ориентир: 7–14 дней', recoveryDetail: 'Общий ориентир AAD для временных реакций на филлеры. Отёк и синяки индивидуальны, возможны серьёзные осложнения. Запас в календаре — 42 дня.',
    sessions: 1, intervalDays: 0, courseSupported: false,
    description: 'Обсуждение формы и пропорций губ с врачом. Необходимость коррекции, препарат и объём определяются на консультации.',
    courseNote: 'Один сеанс для обсуждения. Планер не подбирает препарат и объём.',
    source: 'https://nouvelle.clinic/price', evidence: ['https://www.aad.org/public/cosmetic/wrinkles/fillers-faqs']
  }
];

export const CLINICAL_NOTE = 'Это предварительный календарь для обсуждения с врачом, а не медицинское назначение. Показания, количество сеансов, совместимость и сроки восстановления определяет врач. Запас до события не гарантирует восстановления или результата к дате.';
