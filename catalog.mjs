import { SERVICE_VARIANTS } from './services-data.mjs?v=3';
export const BOOKING_URL='https://klientiks.ru/app2/OOOKLINIKA?utm_source=planer';
export const CLINIC_URL='https://nouvelle.clinic';
export const CATALOG_CHECKED='2026-12-15';
export const REGIONS=[{id:'face',title:'Лицо'},{id:'body',title:'Тело'},{id:'hair',title:'Волосы'},{id:'women',title:'Женское здоровье'},{id:'health',title:'Здоровье и диагностика'}];
export const CATEGORY_LABELS={care:'Уход',massage:'Массаж и обёртывания',peel:'Пилинг',device:'Аппаратная методика',injection:'Инъекции',permanent:'Перманентный макияж',hairremoval:'Лазерная эпиляция',consultation:'Консультация',medical:'По назначению врача',diagnostic:'Обследования',rehabilitation:'Реабилитация'};
export const GOALS=[
 {id:'glow',title:'Свежесть и сияние',detail:'Отдохнувший вид и уход',icon:'sun',region:'face'},
 {id:'hydration',title:'Увлажнение лица',detail:'Комфорт и забота о сухой коже',icon:'drop',region:'face'},
 {id:'texture',title:'Текстура кожи лица',detail:'Гладкость и качество кожи',icon:'layers',region:'face'},
 {id:'tone',title:'Ровный тон лица',detail:'Пигментация и сосудистые изменения',icon:'face',region:'face'},
 {id:'firmness',title:'Упругость лица',detail:'Тонус и контуры',icon:'leaf',region:'face'},
 {id:'expression',title:'Мимические морщины',detail:'Коррекция по показаниям',icon:'smile',region:'face'},
 {id:'lips',title:'Контур губ',detail:'Форма и пропорции',icon:'heart',region:'face'},
 {id:'body-tone',title:'Упругость тела',detail:'Живот, бёдра, руки и декольте',icon:'body',region:'body'},
 {id:'body-contours',title:'Контуры тела',detail:'Массажи и аппаратные методики',icon:'body',region:'body'},
 {id:'body-skin',title:'Кожа тела',detail:'Уход, текстура, растяжки и пигментация',icon:'drop',region:'body'},
 {id:'hair-removal',title:'Гладкость кожи',detail:'Эпиляция выбранных зон',icon:'leaf',region:'body'},
 {id:'hair',title:'Волосы и кожа головы',detail:'Консультация и индивидуальный план',icon:'hair',region:'hair'},
 {id:'permanent',title:'Перманентный макияж',detail:'Брови, веки, губы и камуфляж',icon:'face',region:'face'},
 {id:'skin-health',title:'Здоровье кожи',detail:'Дерматолог и осмотр образований',icon:'shield',region:'health'},
 {id:'women-health',title:'Женское здоровье',detail:'Комфорт и консультация гинеколога',icon:'heart',region:'women'},
 {id:'wellbeing',title:'Самочувствие',detail:'Обследования и сопровождение',icon:'heart',region:'health'},
 {id:'rehabilitation',title:'Восстановление',detail:'Реабилитация по плану врача',icon:'shield',region:'body'}
];

// id | title | subtitle | category | regions | goals | icon | needles | buffer | gap | sessions | interval
// Buffers and gaps are editorial calendar defaults, never proof of medical compatibility.
const rows=`
histolab|Уходы Histolab|Увлажнение, сияние, тонус|care|face|glow,hydration,firmness|sun|0|7|7
exosomes|Экзосомальная терапия|Накожные программы клиники|medical|face,hair|glow,hair|drop|0|review|0
cleansing|Чистки и удаление милиумов|Лицо и спина|care|face,body|texture,body-skin|face|0|21|21
mandelac|Миндальный пилинг|Mediderma Mandelac|peel|face|texture,tone,glow|layers|0|21|21|3|21
peels|Химические пилинги|Mediderma, BioRePeelCl3, Peach Peel|peel|face,body|texture,tone,body-skin|layers|0|35|35
arosha|Обёртывания AROSHA|Уход за кожей тела|massage|body|body-contours,body-skin|body|0|7|7
permanent|Перманентный макияж|Брови, веки, губы, камуфляж|permanent|face,body,hair|permanent|face|1|56|42
face-massage|Скульптурно-буккальный массаж|Массаж лица и альгинатная маска|massage|face|glow,firmness|smile|0|7|7
contour|Контурная пластика|Препарат и объём определяет врач|injection|face|lips,firmness|heart|1|42|28
botulinum|Ботулинотерапия|Зоны и дозировку определяет врач|injection|face|expression|smile|1|28|28
hyperhidrosis|Коррекция гипергидроза|Обсудить повышенную потливость|injection|body|wellbeing|drop|1|28|28
collagen|Коллагеностимуляция|Методики и препараты из прайса|injection|face,body|firmness,body-tone|leaf|1|56|42
biorevitalization|Биоревитализация и мезотерапия|Препарат подбирает врач|injection|face|hydration,texture|drop|1|28|28
lipolysis|Интралипотерапия|Aqualyx · по показаниям|medical|body|body-contours|body|1|review|0
prp|Плазмотерапия|PRP-программы клиники|injection|face,hair|hydration,hair|drop|1|28|28
medical-support|Дополнительные медицинские услуги|Препараты и анестезия по назначению|medical|health|wellbeing|shield|0|review|0
ultraformer|SMAS-лифтинг Ultraformer MPT|Ультразвуковое воздействие|device|face,body|firmness,body-tone|leaf|0|56|42
rf|Микроигольчатый RF-лифтинг|ELLISYS Sense · лицо и тело|device|face,body|firmness,texture,body-tone,body-skin|leaf|1|56|56
geneo|GeneO+|Уход и аппаратные программы|device|face|glow,hydration,firmness|sun|0|14|14
rsleek|Массаж тела R-Sleek|Компрессионный микровибрационный массаж|massage|body|body-contours,body-tone|body|0|7|7|5|7
pdt|Фотодинамическая терапия|ESTETICA Light care|device|face,body|skin-health,texture,body-skin|sun|0|28|28
pressotherapy|Прессотерапия AROSHA|Ноги, живот, комплексные программы|massage|body|body-contours|body|0|7|7
laser-women|Лазерная эпиляция · женские программы|DEKA Motus AX Moveo|hairremoval|face,body|hair-removal|leaf|0|21|42|3|42
laser-men|Лазерная эпиляция · мужские программы|DEKA Motus AX Moveo|hairremoval|face,body|hair-removal|leaf|0|21|42|3|42
ipl|Фотолечение IPL|Stellar M22 · лицо и тело|device|face,body|tone,body-skin|sun|0|35|35
ipl-lift|Фотоомоложение и термолифтинг IPL|Stellar M22|device|face,body|firmness,body-tone|sun|0|35|35
vascular|Удаление сосудов Nd:YAG|Лицо, тело и ноги|device|face,body|tone,body-skin|leaf|0|42|42
photofraction|Photofraction|IPL + ResurFX|device|face,body|texture,tone,body-skin|layers|0|56|56
resurfx|Лазерная шлифовка ResurFX|Лицо, тело, рубцы и стрии|device|face,body|texture,body-skin|layers|0|56|56
resurfx-hair|ResurFX для кожи головы|Волосистая часть головы|medical|hair|hair|hair|0|review|0
indiba|INDIBA для лица|Elite NS anti-age|device|face|firmness,glow|leaf|0|14|14|6|7
indiba-body|INDIBA для тела|Elite NS · процедуры по зонам|device|body|body-tone,body-contours|body|0|14|14
indiba-hair|INDIBA для кожи головы|Трихологическая программа|medical|hair|hair|hair|0|review|0
rehabilitation|Реабилитация INDIBA|До и после пластических операций|rehabilitation|face,body|rehabilitation|shield|0|review|0
consult-cosmetology|Консультация косметолога|Первичный и повторный приём|consultation|face,body|glow,hydration,texture,firmness|face|0|0|0
consult-trichology|Консультация трихолога и трихоскопия|Осмотр волос и кожи головы|consultation|hair|hair|hair|0|0|0
consult-gynecology|Консультация гинеколога|Первичный и специализированный приём|consultation|women|women-health|heart|0|0|0
gyne-hyaluronic|Гиалуроновая кислота в гинекологии|Методики интимной коррекции|medical|women|women-health|heart|1|review|0
gyne-biomimetics|Биомиметики в гинекологии|Программы клиники|medical|women|women-health|heart|1|review|0
gyne-collagen|Полимолочная кислота в гинекологии|По показаниям врача|medical|women|women-health|heart|1|review|0
gyne-prp|Аутоплазмотерапия в гинекологии|PRP-программы клиники|medical|women|women-health|heart|1|review|0
gyne-diagnostics|Гинекологические обследования|Осмотры, анализы и диагностика|diagnostic|women|women-health|shield|0|review|0
gyne-treatment|Гинекологические манипуляции|По назначению врача|medical|women|women-health|shield|0|review|0
gyne-indiba|INDIBA в гинекологии|Программы интимной реабилитации|medical|women|women-health|heart|0|review|0
consult-dermatology|Консультация дерматолога|Приём и дерматоскопия|consultation|face,body|skin-health|shield|0|0|0
skin-removal|Удаление образований и дерматология|Осмотр, удаление, гистология|medical|face,body|skin-health|shield|0|review|0
medical-procedures|Процедурный кабинет|Инъекции, инфузии, забор материала|medical|health|wellbeing|shield|0|review|0
genetics|Генетические ДНК-тесты|MyGenetics · тесты и панели|diagnostic|health|wellbeing|shield|0|review|0
`.trim().split('\n').map(line=>line.split('|'));
function buildProfile(row){
 const [id,title,subtitle,category,area,targets,icon,needles,buffer,gap,number='1',interval='0']=row;
 const doctorOnly=buffer==='review',bufferDays=doctorOnly?null:Number(buffer),sessions=Number(number);
 let recovery='Индивидуально',recoveryDetail='Реакция зависит от зоны, методики и особенностей организма. Специалист уточнит восстановление на консультации.';
 if(category==='consultation'){recovery='Не требуется для консультации';recoveryDetail='Дополнительные обследования и их сроки согласуются отдельно.';}
 if(category==='hairremoval'){recovery='Ориентир: 1–3 дня';recoveryDetail='Возможны покраснение и отёк. Общий ориентир для лазерной эпиляции не исключает индивидуальной реакции. Загар и уход обсудите со специалистом.';}
 if(id==='mandelac'){recovery='Ориентир: 1–7 дней';recoveryDetail='Общий ориентир для поверхностных пилингов. Глубину воздействия и восстановление уточняет врач.';}
 if(category==='injection'){recovery='Уточняет врач';recoveryDetail='Возможны отёк, чувствительность и синяки. Срок зависит от препарата, техники и зоны воздействия.';}
 if(id==='rf'){recovery='Уточняет врач';recoveryDetail='Возможны покраснение, отёчность и более длительные реакции. Изменения кожи могут развиваться несколько месяцев.';}
 if(doctorOnly){recovery='По плану врача';recoveryDetail='Показания, подготовку, число посещений и восстановление определяет врач. Процедура не назначается автоматически по дате события.';}
 return {id,title,subtitle,category,regions:area.split(','),goals:targets.split(','),icon,injection:needles==='1',bufferDays,gapDays:Number(gap),sessions,intervalDays:Number(interval),doctorOnly,courseSupported:sessions>1,variants:SERVICE_VARIANTS[id]||[],recovery,recoveryDetail,
 description:doctorOnly?'Добавьте услугу в план, чтобы обсудить её необходимость и сроки с профильным специалистом.':`Выберите зону или вариант услуги. Конкретную программу «${title}» согласуйте со специалистом.`,
 courseNote:sessions>1?'Возможен пример курса. Число сеансов и интервалы подтверждает специалист; пакет из прайса не означает назначение курса.':'В предварительном плане один визит. Необходимость повторений и сочетания с другими методиками определяет специалист.',source:'https://nouvelle.clinic/price'};
}
export const PROCEDURES=rows.map(buildProfile);
// Officially published directions without itemized price lines: discussion only.
for(const [id,title,goals,regions] of [
 ['endocrinology','Эндокринология','wellbeing','health'],['neurology','Неврология','wellbeing','health'],
 ['psychotherapy','Психотерапия','wellbeing','health'],['preventive','Превентивная медицина','wellbeing','health'],
 ['nutrition','Диетология и программы похудения','wellbeing,body-contours','health,body'],
 ['osteopathy','Мануальная терапия и остеопатия','rehabilitation,wellbeing','body,health'],
 ['checkups','Чек-ап и комплексные программы','wellbeing','health']
])PROCEDURES.push({...buildProfile([id,title,'Направление клиники','medical',regions,goals,'shield','0','review','0']),variants:[{id:`${id}-discussion`,title:`Обсудить направление «${title}»`,regions:regions.split(','),count:1}],source:CLINIC_URL});
export const PROCEDURE_MAP=new Map(PROCEDURES.map(p=>[p.id,p]));
export const LEGACY_PROCEDURE_IDS={'histolab-glow':'histolab','histolab-hydration':'histolab',lips:'contour'};
export const CLINICAL_NOTE='Это предварительный календарь для обсуждения с врачом. Показания, количество сеансов, совместимость процедур и восстановление определяет специалист. Запас времени не гарантирует результат к дате. Медицинские услуги по показаниям включаются как вопросы для согласования с врачом.';
