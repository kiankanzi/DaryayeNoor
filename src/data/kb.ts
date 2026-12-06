import type { KBArticle } from './types';

// Knowledge base built from daryayenoorclinic.com (see docs/site-content.md).
// Collected from search-engine excerpts of the site; replace with full page text before production.
const S = 'https://daryayenoorclinic.com';
const D = '2026-12-06T00:00:00.000Z';

export const seedKB: KBArticle[] = [
  // ---------------- Care instructions (مراقبتها) ----------------
  {
    id: 'kb-care-extraction', category: 'care', procedures: ['extraction'], updatedAt: D,
    source: `${S}/مراقبتها/مراقبت-های-پس-از-کشیدن-دندان/`,
    title: { fa: 'مراقبت‌های پس از کشیدن دندان', en: 'Care after a tooth extraction' },
    tags: ['کشیدن', 'کشیدن دندان', 'خونریزی', 'نی', 'سیگار', 'یخ', 'تورم', 'extraction', 'pulled', 'bleeding', 'straw', 'swelling', 'ice'],
    body: {
      fa: [
        'پس از گذشت دو ساعت می‌توانید به آرامی نوشیدن و خوردن غذاهای با دمای معمولی را شروع کنید.',
        'تا حدود ۷۲ ساعت سیگار نکشید و از نی استفاده نکنید؛ هر دو خونریزی را تشدید می‌کنند.',
        'در ۲۴ ساعت اول ناحیه کشیده‌شده را مسواک نزنید. از روز دوم شستشو با دهانشویه یا آب‌نمک رقیق را شروع کنید.',
        'کمپرس یخ در ۲۴ تا ۴۸ ساعت اول به کاهش تورم کمک می‌کند.',
        'علائم هشدار: درد شدید پس از سه روز، خونریزی کنترل‌نشدنی، تب و لرز یا بوی عفونت. در این صورت فوراً به کلینیک مراجعه کنید.',
      ],
      en: [
        'After two hours you can gently start drinking and eating food at normal temperature.',
        'Do not smoke or use a straw for about 72 hours; both make bleeding worse.',
        'Do not brush the extraction site for the first 24 hours. From day two, rinse with mouthwash or mild salt water.',
        'An ice pack during the first 24–48 hours helps reduce swelling.',
        'Warning signs: severe pain after three days, bleeding that will not stop, fever or chills, or a smell of infection. Come to the clinic straight away.',
      ],
    },
  },
  {
    id: 'kb-care-rootcanal', category: 'care', procedures: ['rootCanal', 'pulpotomy'], updatedAt: D,
    source: `${S}/مراقبتها/مراقبت-های-لازم-پس-از-درمان-ریشه`,
    title: { fa: 'مراقبت‌های لازم پس از درمان ریشه (عصب‌کشی)', en: 'Care after a root canal' },
    tags: ['عصب', 'عصب کشی', 'عصب‌کشی', 'درمان ریشه', 'ریشه', 'root canal', 'nerve', 'endodontic', 'rct'],
    body: {
      fa: [
        'تا ۲ ساعت با دندان درمان‌شده غذای سفت نجوید و تا ۲۴ ساعت از سمت دیگر دهان برای جویدن استفاده کنید.',
        'داروهای تجویزشده را دقیقاً طبق دستور دندانپزشک مصرف کنید.',
        'اگر پس از عصب‌کشی دچار عفونت همراه با ورم صورت یا گوش شدید، به دندانپزشک مراجعه کنید؛ ممکن است به آنتی‌بیوتیک نیاز باشد.',
      ],
      en: [
        'Do not chew hard food with the treated tooth for 2 hours, and chew on the other side for 24 hours.',
        'Take any prescribed medicine exactly as your dentist instructed.',
        'If you get an infection with swelling of the face or ear after a root canal, see your dentist; antibiotics may be needed.',
      ],
    },
  },
  {
    id: 'kb-care-filling', category: 'care', procedures: ['filling', 'sealant'], updatedAt: D,
    source: `${S}/مراقبتها/مراقبت-های-لازم-پس-از-درمان-ترمیم-دندان`,
    title: { fa: 'مراقبت‌های لازم پس از ترمیم (پرکردن) دندان', en: 'Care after a filling' },
    tags: ['ترمیم', 'پرکردن', 'پر کردن', 'پرکردگی', 'کامپوزیت', 'آمالگام', 'filling', 'composite', 'restoration', 'cavity'],
    body: {
      fa: [
        'تا ۲ ساعت چیزی نخورید و تا ۸ ساعت با سمت دیگر دهان بجوید.',
        'استفاده از نخ دندان را از روز بعد از سر بگیرید.',
        'اگر پس از ۳ تا ۴ روز هنوز درد دارید، ممکن است پرکردگی بلند باشد و نیاز به اصلاح داشته باشد؛ با کلینیک تماس بگیرید.',
      ],
      en: [
        'Do not eat for 2 hours, and chew on the other side for 8 hours.',
        'Resume flossing from the next day.',
        'If it still hurts after 3–4 days, the filling may be too high and need adjusting; contact the clinic.',
      ],
    },
  },
  {
    id: 'kb-care-crown', category: 'care', procedures: ['crown', 'bridge'], updatedAt: D,
    source: `${S}/مراقبتها/مراقبت-های-لازم-پس-از-درمان-روکش`,
    title: { fa: 'مراقبت‌های لازم پس از روکش دندان', en: 'Care after a crown' },
    tags: ['روکش', 'کراون', 'زیرکونیا', 'بریج', 'پل', 'crown', 'cap', 'zirconia', 'bridge'],
    body: {
      fa: [
        'مسواک زدن و نخ دندان کشیدن منظم را ادامه دهید و از دهانشویه حاوی فلوراید استفاده کنید.',
        'اگر روکش بلند به نظر می‌رسد، پس از دو روز برای اصلاح به دندانپزشک مراجعه کنید.',
        'درد پس از روکش علت‌های مختلفی دارد؛ اگر ادامه پیدا کرد برای معاینه مراجعه کنید.',
      ],
      en: [
        'Keep brushing and flossing regularly and use a fluoride mouthwash.',
        'If the crown feels high, see your dentist after two days to have it adjusted.',
        'Pain after a crown can have several causes; if it continues, come in for an exam.',
      ],
    },
  },
  {
    id: 'kb-care-surgery', category: 'care', procedures: ['extraction', 'boneGraft', 'implant'], updatedAt: D,
    source: `${S}/مراقبتها/مراقبت-های-لازم-پس-از-درمان-جراحی-دندان`,
    title: { fa: 'مراقبت‌های لازم پس از جراحی دندان', en: 'Care after dental surgery' },
    tags: ['جراحی', 'دندان عقل', 'عقل', 'نهفته', 'بخیه', 'surgery', 'wisdom', 'impacted', 'stitches'],
    body: {
      fa: [
        'کمی درد، تورم و خونابه در روزهای اول طبیعی است.',
        'در ابتدا و تا چند روز غذای نرم بخورید و از غذا و نوشیدنی داغ پرهیز کنید.',
        'در روزهای اول سیگار نکشید، از نی استفاده نکنید و فعالیت بدنی شدید نداشته باشید.',
        'در صورت درد یا تورم شدید، خونریزی زیاد یا تب، با کلینیک تماس بگیرید.',
      ],
      en: [
        'Some pain, swelling and blood-tinged saliva in the first days is normal.',
        'Eat soft food at first and for a few days, and avoid hot food and drinks.',
        'In the first days do not smoke, do not use a straw and avoid hard physical activity.',
        'If you have severe pain or swelling, heavy bleeding or fever, contact the clinic.',
      ],
    },
  },
  {
    id: 'kb-care-gum', category: 'care', procedures: ['scaling'], updatedAt: D,
    source: `${S}/مراقبتها/مراقبت-های-لازم-پس-از-درمان-جراحی-لثه`,
    title: { fa: 'مراقبت‌های لازم پس از جراحی لثه', en: 'Care after gum surgery' },
    tags: ['لثه', 'جراحی لثه', 'پانسمان', 'پیوند لثه', 'gum', 'gums', 'periodontal', 'graft', 'dressing'],
    body: {
      fa: [
        'در روز اول از دهانشویه استفاده نکنید و مسواک نزنید.',
        'سیگار نکشید و تا چند روز از فعالیت بدنی شدید و حمام آب گرم پرهیز کنید.',
        'برای کاهش تورم، ناحیه را از بیرون دهان با کیسه یخ کمپرس کنید (هر ده دقیقه یک‌بار، به مدت چند دقیقه).',
        'از روز بعد غذای نرم بخورید و با سمتی که پانسمان ندارد بجوید.',
        'دندان ممکن است به سرما و گرما کمی حساس شود که به مرور کم شده و از بین می‌رود.',
      ],
      en: [
        'On the first day do not use mouthwash and do not brush.',
        'Do not smoke, and avoid hard physical activity and hot baths for a few days.',
        'To reduce swelling, apply an ice bag outside the mouth (a few minutes every ten minutes).',
        'From the next day eat soft food and chew on the side without the dressing.',
        'Teeth may become a little sensitive to hot and cold; this fades over time.',
      ],
    },
  },
  {
    id: 'kb-care-ortho', category: 'care', updatedAt: D,
    source: `${S}/مراقبتها/مراقبت-های-لازم-پس-از-درمان-ارتودنسی-ثابت`,
    title: { fa: 'مراقبت‌های لازم در ارتودنسی ثابت', en: 'Care with fixed braces' },
    tags: ['ارتودنسی', 'براکت', 'سیم', 'تخمه', 'آدامس', 'ته دیگ', 'گز', 'braces', 'orthodontic', 'brackets', 'wire', 'gum'],
    body: {
      fa: [
        'از شکستن تنقلات سفت مانند تخمه و بادام با دندان خودداری کنید.',
        'از خوردن ته‌دیگ، گز و آدامس پرهیز کنید.',
      ],
      en: [
        'Do not crack hard snacks such as sunflower seeds or almonds with your teeth.',
        'Avoid tahdig (crispy rice), gaz (nougat) and chewing gum.',
      ],
    },
  },
  {
    id: 'kb-care-laminate', category: 'care', procedures: ['veneer'], updatedAt: D,
    source: `${S}/درمانها/لمینت/`,
    title: { fa: 'مراقبت از لمینت دندان', en: 'Looking after laminate veneers' },
    tags: ['لمینت', 'ونیر', 'کامپوزیت ونیر', 'رنگ', 'چای', 'قهوه', 'laminate', 'veneer', 'veneers', 'stain', 'coffee', 'tea'],
    body: {
      fa: [
        'حداقل روزی دو بار با مسواک نرم مسواک بزنید و برای فاصله بین دندان‌ها از نخ دندان استفاده کنید.',
        'از گاز زدن اجسام سخت، پاره کردن و کندن با دندان و شکستن پوست سخت آجیل خودداری کنید.',
        'مصرف زیاد چای، قهوه و نوشابه باعث تغییر رنگ و آسیب لمینت می‌شود.',
        'معاینات دوره‌ای دندان، لثه و وضعیت لمینت ضروری است.',
      ],
      en: [
        'Brush at least twice a day with a soft brush and floss between the teeth.',
        'Do not bite hard objects, tear or pull things with your teeth, or crack nut shells.',
        'A lot of tea, coffee and soft drinks stains and damages laminates.',
        'Regular check-ups of your teeth, gums and laminates are essential.',
      ],
    },
  },
  {
    id: 'kb-care-implant', category: 'care', procedures: ['implant'], updatedAt: D,
    source: `${S}/درمانها/ایمپلنت`,
    title: { fa: 'مراقبت پس از ایمپلنت', en: 'Care after an implant' },
    tags: ['ایمپلنت', 'کاشت', 'دهانشویه', 'کلرهگزیدین', 'implant', 'implants', 'chlorhexidine', 'mouthwash'],
    body: {
      fa: [
        'تمیز نگه داشتن محیط اطراف ایمپلنت برای جلوگیری از عفونت و بهبود بهتر بسیار مهم است.',
        'استفاده از دهانشویه ضدمیکروب بدون الکل مانند کلرهگزیدین توصیه می‌شود.',
        'نکات مراقبت پس از جراحی دندان (غذای نرم، پرهیز از سیگار و نی) در روزهای اول رعایت شود.',
      ],
      en: [
        'Keeping the area around the implant clean is very important to prevent infection and help healing.',
        'An alcohol-free antimicrobial mouthwash such as chlorhexidine is recommended.',
        'Follow the dental-surgery care advice (soft food, no smoking, no straws) for the first days.',
      ],
    },
  },

  // ---------------- Services (درمانها) ----------------
  {
    id: 'kb-svc-overview', category: 'service', updatedAt: D, source: `${S}/english`,
    title: { fa: 'خدمات کلینیک دریای نور', en: 'Services at Daryaye Noor' },
    tags: ['خدمات', 'درمان', 'درمانها', 'services', 'treatments', 'offer', 'do you'],
    body: {
      fa: [
        'خدمات اصلی: ایمپلنت، ارتودنسی (ثابت و متحرک)، دندانپزشکی زیبایی (لمینت، کامپوزیت ونیر، بلیچینگ و طراحی لبخند)، جراحی دهان، فک و صورت، درمان ریشه تخصصی، دندانپزشکی کودکان و جراحی لثه.',
        'خدمات دیگر: پیوند استخوان، سینوس لیفت، فیشور سیلانت، ترمیم کامپوزیت، پروتز و دندان مصنوعی، روکش زیرکونیا، بریج، کشیدن دندان و دندان عقل، پیوند لثه و جرمگیری.',
        'امکانات: رادیوگرافی دیجیتال، اسکنر داخل دهانی، لابراتوار پروتز اختصاصی و اتاق عمل برای جراحی‌های پیچیده.',
      ],
      en: [
        'Main services: implants, orthodontics (fixed and removable), cosmetic dentistry (laminates, composite veneers, bleaching, smile design), oral and maxillofacial surgery, specialist root canal treatment, pediatric dentistry and gum surgery.',
        'Also: bone graft, sinus lift, fissure sealant, composite fillings, prostheses and dentures, zirconia crowns, bridges, extractions and wisdom teeth, gum graft and scaling.',
        'Facilities: digital radiography, intraoral scanner, in-house prosthesis lab and operating rooms for complex surgery.',
      ],
    },
  },
  {
    id: 'kb-svc-rootcanal', category: 'service', procedures: ['rootCanal'], updatedAt: D,
    source: `${S}/درمانها/درمان-ریشه-تخصصی`,
    title: { fa: 'درمان ریشه تخصصی', en: 'Specialist root canal treatment' },
    tags: ['درمان ریشه', 'عصب کشی', 'اندو', 'لیزر', 'اپکس', 'root canal', 'endodontist', 'laser'],
    body: {
      fa: [
        'هدف درمان ریشه حفظ دندان طبیعی و رفع درد ناشی از عفونت است.',
        'در کلینیک از اپکس لوکیتور، فایل‌های روتاری و لیزر برای ضدعفونی کانال‌ها استفاده می‌شود.',
        'متخصصان درمان ریشه کلینیک: دکتر حسن مصلحتی، دکتر گلاره قبادی و دکتر مرتضی معطری.',
      ],
      en: [
        'Root canal treatment aims to save the natural tooth and relieve pain caused by infection.',
        'The clinic uses an apex locator, rotary files and laser disinfection of the canals.',
        'The clinic’s endodontists: Dr. Hassan Maslahati, Dr. Gelareh Ghobadi and Dr. Morteza Moattari.',
      ],
    },
  },
  {
    id: 'kb-svc-laminate', category: 'service', procedures: ['veneer'], updatedAt: D,
    source: `${S}/درمانها/لمینت/`,
    title: { fa: 'لمینت دندان', en: 'Laminate veneers' },
    tags: ['لمینت', 'ونیر', 'زیبایی', 'طراحی لبخند', 'laminate', 'veneer', 'cosmetic', 'smile'],
    body: {
      fa: [
        'لمینت یک کار لابراتواری است و دندان‌ها به اندازه ضخامت یک لنز تراشیده می‌شوند.',
        'لمینت در کنار کامپوزیت ونیر و بلیچینگ از خدمات بخش زیبایی کلینیک است.',
      ],
      en: [
        'Laminates are made in a dental lab; the teeth are shaved down by about the thickness of a contact lens.',
        'Laminates, composite veneers and bleaching are part of the clinic’s cosmetic department.',
      ],
    },
  },
  {
    id: 'kb-svc-implant', category: 'service', procedures: ['implant', 'boneGraft'], updatedAt: D,
    source: `${S}/درمانها/ایمپلنت`,
    title: { fa: 'ایمپلنت دندان', en: 'Dental implants' },
    tags: ['ایمپلنت', 'کاشت', 'پیوند استخوان', 'سینوس لیفت', 'implant', 'bone graft', 'sinus lift', 'missing tooth'],
    body: {
      fa: [
        'ایمپلنت جایگزین دندان از دست رفته است و در صورت نیاز با پیوند استخوان یا سینوس لیفت همراه می‌شود.',
        'پس از کشیدن دندان عفونی، بهتر است حداکثر ۶ ماه بعد برای ایمپلنت اقدام شود.',
        'جراحی و ایمپلنت در کلینیک توسط دکتر مجتبی آزادبخت، متخصص جراحی دهان، فک و صورت انجام می‌شود.',
      ],
      en: [
        'An implant replaces a missing tooth, combined with a bone graft or sinus lift when needed.',
        'After extracting an infected tooth, it is best to place the implant within 6 months at most.',
        'Implant surgery at the clinic is done by Dr. Mojtaba Azadbakht, oral and maxillofacial surgeon.',
      ],
    },
  },
  {
    id: 'kb-svc-pediatric', category: 'service', procedures: ['pulpotomy'], updatedAt: D,
    source: `${S}/درمانها/دندان‌پزشکی-کودکان`,
    title: { fa: 'دندانپزشکی کودکان', en: 'Children’s dentistry' },
    tags: ['کودک', 'کودکان', 'بچه', 'دندان شیری', 'پالپوتومی', 'پالپکتومی', 'child', 'children', 'kids', 'baby teeth', 'pulpotomy'],
    body: {
      fa: [
        'کلینیک بخش ویژه کودکان دارد که هدف آن کاهش ترس کودک از دندانپزشکی است.',
        'برای عصب‌کشی دندان شیری دو روش وجود دارد: پالپوتومی که فقط پالپ تاج را برمی‌دارد، و پالپکتومی که در التهاب شدید، پالپ تاج و ریشه را درمان می‌کند.',
      ],
      en: [
        'The clinic has a dedicated children’s section designed to reduce children’s fear of the dentist.',
        'There are two ways to treat the nerve of a baby tooth: pulpotomy removes only the pulp in the crown, and pulpectomy treats the crown and root pulp when inflammation is severe.',
      ],
    },
  },
  {
    id: 'kb-svc-ortho', category: 'service', updatedAt: D,
    source: `${S}/مقالات/بهترین-سن-برای-درمان-ارتودنسی`,
    title: { fa: 'ارتودنسی و بهترین سن شروع', en: 'Orthodontics and the best age to start' },
    tags: ['ارتودنسی', 'سن', 'ثابت', 'متحرک', 'نامرتب', 'orthodontics', 'braces', 'age', 'crooked'],
    body: {
      fa: [
        'کلینیک برای اصلاح ناهنجاری‌های فکی و دندانی از ارتودنسی ثابت و متحرک استفاده می‌کند.',
        'زمان مناسب شروع درمان برای دختران حدود ۹ سالگی و برای پسران حدود ۱۱ سالگی است.',
        'معاینه اولیه ارتودنسی بین ۷ تا ۹ سالگی توصیه می‌شود.',
      ],
      en: [
        'The clinic uses fixed and removable orthodontics to correct jaw and tooth alignment problems.',
        'A good time to start is around age 9 for girls and around 11 for boys.',
        'A first orthodontic check between ages 7 and 9 is recommended.',
      ],
    },
  },

  // ---------------- FAQ ----------------
  {
    id: 'kb-faq-cost', category: 'faq', updatedAt: D, source: `${S}/سوالات-متداول`,
    title: { fa: 'هزینه درمان چقدر است؟', en: 'How much will my treatment cost?' },
    tags: ['هزینه', 'قیمت', 'تعرفه', 'چقدر', 'بیمه', 'cost', 'price', 'how much', 'fee', 'insurance'],
    body: {
      fa: [
        'تا زمانی که درمان دقیق مشخص نشده باشد، نمی‌توان هزینه را تخمین زد.',
        'برای تعیین درمان و هزینه، ابتدا معاینه حضوری و عکس رادیوگرافی لازم است.',
      ],
      en: [
        'The cost cannot be estimated until the exact treatment is known.',
        'An exam in person and an X-ray are needed first to decide the treatment and its cost.',
      ],
    },
  },
  {
    id: 'kb-faq-mouthwash', category: 'faq', updatedAt: D, source: `${S}/سوالات-متداول`,
    title: { fa: 'بعد از دهانشویه چه زمانی می‌توانم بخورم؟', en: 'When can I eat after using mouthwash?' },
    tags: ['دهانشویه', 'خوردن', 'آشامیدن', 'mouthwash', 'rinse', 'eat', 'drink'],
    body: {
      fa: ['پس از استفاده از دهانشویه حداقل ۳۰ دقیقه چیزی نخورید و ننوشید.'],
      en: ['After using mouthwash, do not eat or drink for at least 30 minutes.'],
    },
  },
  {
    id: 'kb-faq-wisdom', category: 'faq', procedures: ['extraction'], updatedAt: D, source: `${S}/سوالات-متداول`,
    title: { fa: 'آیا بعد از کشیدن دندان عقل روکش لازم است؟', en: 'Do I need a crown after a wisdom tooth extraction?' },
    tags: ['دندان عقل', 'عقل', 'روکش', 'wisdom', 'crown'],
    body: {
      fa: ['خیر؛ بعد از کشیدن دندان عقل نیازی به روکش نیست.'],
      en: ['No. After a wisdom tooth is extracted, no crown is needed.'],
    },
  },
  {
    id: 'kb-faq-diagnosis', category: 'faq', updatedAt: D, source: `${S}/سوالات-متداول`,
    title: { fa: 'آیا می‌توانید مشکل دندانم را آنلاین تشخیص دهید؟', en: 'Can you diagnose my tooth problem online?' },
    tags: ['تشخیص', 'درد', 'دندان درد', 'عکس', 'diagnose', 'pain', 'toothache', 'what is wrong'],
    body: {
      fa: [
        'برای پاسخ دقیق، ابتدا باید عکس رادیوگرافی تهیه و معاینه حضوری انجام شود.',
        'می‌توانید از بخش «رزرو مشاوره» یک وقت حضوری یا ویدیویی بگیرید.',
      ],
      en: [
        'For an accurate answer an X-ray and an exam in person are needed first.',
        'You can book an in-person or video consultation from “Book a consultation”.',
      ],
    },
  },

  // ---------------- Clinic info ----------------
  {
    id: 'kb-clinic-hours', category: 'clinic', updatedAt: D, source: `${S}/english`,
    title: { fa: 'ساعات کاری کلینیک', en: 'Opening hours' },
    tags: ['ساعت', 'ساعات کاری', 'باز', 'تعطیل', 'جمعه', 'پنجشنبه', 'hours', 'open', 'closed', 'friday', 'thursday', 'when'],
    body: {
      fa: ['شنبه تا چهارشنبه: ۹ صبح تا ۸ شب.', 'پنجشنبه: ۹ صبح تا ۳ بعدازظهر.', 'جمعه‌ها کلینیک تعطیل است.'],
      en: ['Saturday to Wednesday: 9 AM to 8 PM.', 'Thursday: 9 AM to 3 PM.', 'The clinic is closed on Fridays.'],
    },
  },
  {
    id: 'kb-clinic-contact', category: 'clinic', updatedAt: D, source: `${S}/تماس-با-ما`,
    title: { fa: 'آدرس و تماس', en: 'Address and contact' },
    tags: ['آدرس', 'نشانی', 'تلفن', 'شماره', 'واتساپ', 'کجا', 'تماس', 'address', 'location', 'where', 'phone', 'whatsapp', 'contact', 'call'],
    body: {
      fa: [
        'تهران، خیابان بهشتی، خیابان سرافراز، بین هشتم و دهم، پلاک ۳۸، طبقه دوم (محدوده عباس‌آباد).',
        'تلفن نوبت‌دهی: ۰۲۱-۸۸۱۷۸۶۱۰ و ۰۲۱-۸۸۷۶۹۳۷۸. واتساپ: ۰۹۳۹۲۷۹۸۰۸۸.',
        'کلینیک از تیر ۱۳۹۴ فعالیت می‌کند.',
      ],
      en: [
        'Tehran, Beheshti St., Sarafraz St., between the 8th and 10th alleys, No. 38, 2nd floor (Abbas Abad).',
        'Appointments: 021-88178610 and 021-88769378. WhatsApp: 0939 279 8088.',
        'The clinic has been open since July 2015.',
      ],
    },
  },
  {
    id: 'kb-clinic-team', category: 'clinic', updatedAt: D, source: `${S}/پزشکان-کلینیک`,
    title: { fa: 'پزشکان کلینیک', en: 'Our dentists' },
    tags: ['پزشک', 'پزشکان', 'دکتر', 'متخصص', 'تیم', 'dentist', 'dentists', 'doctor', 'specialist', 'team', 'who'],
    body: {
      fa: [
        'جراحی دهان، فک و صورت و ایمپلنت: دکتر مجتبی آزادبخت.',
        'پروتزهای دندانی: دکتر محمد محمدی.',
        'درمان ریشه: دکتر حسن مصلحتی، دکتر گلاره قبادی، دکتر مرتضی معطری.',
        'جراحی لثه (پریو): دکتر مهرنوش رضوان.',
        'دندانپزشکان عمومی از جمله: دکتر رزا رضایی، دکتر علیرضا شکروی، دکتر علی‌اصغر رضایی، دکتر صفورا منصورفر.',
      ],
      en: [
        'Oral and maxillofacial surgery and implants: Dr. Mojtaba Azadbakht.',
        'Prosthodontics: Dr. Mohammad Mohammadi.',
        'Root canal: Dr. Hassan Maslahati, Dr. Gelareh Ghobadi, Dr. Morteza Moattari.',
        'Gum surgery (periodontics): Dr. Mehrnoosh Rezvan.',
        'General dentists including Dr. Roza Rezaei, Dr. Alireza Shokravi, Dr. Ali-Asghar Rezaei and Dr. Safoura Mansourfar.',
      ],
    },
  },
];
