// Generates public/datasets/totalsegmentator/labels.json
// Label ids follow TotalSegmentator v2 "total" task (117 classes).
// Run: node scripts/build_labels.mjs
import { writeFileSync } from 'node:fs';

const L = []; // [id, key, en, th, system, color(hex), descEn, descTh]
const add = (...a) => L.push(a);

// ---- Organs ----
add(1, 'spleen', 'Spleen', 'ม้าม', 'lymphatic', '#9d3b5a',
  'Largest lymphoid organ, left upper quadrant beneath ribs 9–11; filters blood and recycles old red cells.',
  'อวัยวะน้ำเหลืองที่ใหญ่ที่สุด อยู่ช่องท้องด้านซ้ายบนใต้ซี่โครงที่ 9–11 ทำหน้าที่กรองเลือดและทำลายเม็ดเลือดแดงเก่า');
add(2, 'kidney_right', 'Right kidney', 'ไตขวา', 'urogenital', '#c8643c',
  'Retroperitoneal organ that filters blood to make urine; lies slightly lower than the left because of the liver.',
  'อวัยวะหลังเยื่อบุช่องท้อง กรองเลือดสร้างปัสสาวะ อยู่ต่ำกว่าไตซ้ายเล็กน้อยเพราะมีตับอยู่ด้านบน');
add(3, 'kidney_left', 'Left kidney', 'ไตซ้าย', 'urogenital', '#d9774f',
  'Retroperitoneal organ at about T12–L3; hilum faces medially with renal vein, artery and pelvis.',
  'อวัยวะหลังเยื่อบุช่องท้องระดับประมาณ T12–L3 ขั้วไต (hilum) หันเข้าด้านในมีหลอดเลือดดำ แดง และกรวยไต');
add(4, 'gallbladder', 'Gallbladder', 'ถุงน้ำดี', 'digestive', '#4caf50',
  'Pear-shaped sac on the inferior surface of the liver that stores and concentrates bile; near-water density on CT.',
  'ถุงรูปลูกแพร์ใต้ผิวล่างของตับ เก็บและทำให้น้ำดีเข้มข้น ใน CT มีความหนาแน่นใกล้เคียงน้ำ');
add(5, 'liver', 'Liver', 'ตับ', 'digestive', '#8b4a2b',
  'Largest solid organ, right upper quadrant; metabolism, bile production, dual blood supply (portal vein + hepatic artery).',
  'อวัยวะตันที่ใหญ่ที่สุด อยู่ช่องท้องขวาบน ทำหน้าที่เมแทบอลิซึม สร้างน้ำดี ได้รับเลือดสองทาง (หลอดเลือดดำพอร์ทัล + หลอดเลือดแดงตับ)');
add(6, 'stomach', 'Stomach', 'กระเพาะอาหาร', 'digestive', '#e8a87c',
  'J-shaped dilatation of the gut in the left upper quadrant between oesophagus and duodenum; often contains air/fluid.',
  'ส่วนขยายของทางเดินอาหารรูปตัว J อยู่ช่องท้องซ้ายบน ระหว่างหลอดอาหารกับลำไส้เล็กส่วนต้น มักมีลมหรือน้ำอยู่ภายใน');
add(7, 'pancreas', 'Pancreas', 'ตับอ่อน', 'digestive', '#f2c14e',
  'Retroperitoneal gland across L1–L2: head in the duodenal C-loop, tail toward the splenic hilum; exocrine and endocrine.',
  'ต่อมหลังเยื่อบุช่องท้องพาดผ่านระดับ L1–L2 ส่วนหัวอยู่ในโค้งตัว C ของลำไส้เล็กส่วนต้น ส่วนหางชี้ไปทางขั้วม้าม มีทั้งหน้าที่ต่อมมีท่อและไร้ท่อ');
add(8, 'adrenal_gland_right', 'Right adrenal gland', 'ต่อมหมวกไตขวา', 'endocrine', '#ff6f91',
  'Thin Y/inverted-V shaped gland above the right kidney, posterior to the IVC; secretes cortisol, aldosterone and catecholamines.',
  'ต่อมบางรูปตัว Y หรือ V คว่ำ อยู่เหนือไตขวาด้านหลังหลอดเลือดดำใหญ่ส่วนล่าง หลั่งคอร์ติซอล อัลโดสเตอโรน และแคทีโคลามีน');
add(9, 'adrenal_gland_left', 'Left adrenal gland', 'ต่อมหมวกไตซ้าย', 'endocrine', '#ff8fab',
  'Lambda-shaped gland anteromedial to the upper pole of the left kidney, lateral to the crus of the diaphragm.',
  'ต่อมรูปแลมบ์ดาอยู่ด้านหน้าในของขั้วบนไตซ้าย ด้านข้างของขากะบังลม');
add(10, 'lung_upper_lobe_left', 'Left lung, upper lobe', 'ปอดซ้าย กลีบบน', 'respiratory', '#7fb3d5',
  'Upper lobe of the left lung including the lingula; separated from the lower lobe by the oblique fissure.',
  'กลีบบนของปอดซ้ายรวมส่วนลิงกูลา แยกจากกลีบล่างด้วยร่องเฉียง (oblique fissure)');
add(11, 'lung_lower_lobe_left', 'Left lung, lower lobe', 'ปอดซ้าย กลีบล่าง', 'respiratory', '#5499c7',
  'Posterior-inferior lobe of the left lung resting on the diaphragm.',
  'กลีบด้านหลังล่างของปอดซ้าย วางอยู่บนกะบังลม');
add(12, 'lung_upper_lobe_right', 'Right lung, upper lobe', 'ปอดขวา กลีบบน', 'respiratory', '#a9cce3',
  'Upper lobe of the right lung, above the horizontal fissure.',
  'กลีบบนของปอดขวา อยู่เหนือร่องแนวนอน (horizontal fissure)');
add(13, 'lung_middle_lobe_right', 'Right lung, middle lobe', 'ปอดขวา กลีบกลาง', 'respiratory', '#85c1e9',
  'Wedge-shaped lobe between horizontal and oblique fissures, adjacent to the right heart border.',
  'กลีบรูปลิ่มระหว่างร่องแนวนอนและร่องเฉียง อยู่ชิดขอบหัวใจด้านขวา');
add(14, 'lung_lower_lobe_right', 'Right lung, lower lobe', 'ปอดขวา กลีบล่าง', 'respiratory', '#2e86c1',
  'Largest lobe of the right lung, posterior and inferior, resting on the right hemidiaphragm.',
  'กลีบที่ใหญ่ที่สุดของปอดขวา อยู่ด้านหลังและล่าง วางบนกะบังลมด้านขวา');
add(15, 'esophagus', 'Oesophagus', 'หลอดอาหาร', 'digestive', '#d98880',
  'Muscular tube from pharynx to stomach, posterior to the trachea and left atrium, passing the diaphragm at T10.',
  'ท่อกล้ามเนื้อจากคอหอยถึงกระเพาะอาหาร อยู่หลังหลอดลมและหัวใจห้องบนซ้าย ผ่านกะบังลมที่ระดับ T10');
add(16, 'trachea', 'Trachea', 'หลอดลมใหญ่', 'respiratory', '#48c9b0',
  'Air-filled tube from the larynx (C6) to the carina (~T4/T5) supported by C-shaped cartilage rings.',
  'ท่ออากาศจากกล่องเสียง (C6) ถึงจุดแยก carina (~T4/T5) มีกระดูกอ่อนรูปตัว C ค้ำไว้');
add(17, 'thyroid_gland', 'Thyroid gland', 'ต่อมไทรอยด์', 'endocrine', '#c39bd3',
  'Butterfly-shaped gland anterior to the trachea at C5–T1; hyperdense on CT because it contains iodine.',
  'ต่อมรูปผีเสื้ออยู่หน้าหลอดลมระดับ C5–T1 มีความหนาแน่นสูงใน CT เพราะมีไอโอดีน');
add(18, 'small_bowel', 'Small bowel', 'ลำไส้เล็ก (เจจูนัม/ไอเลียม)', 'digestive', '#f5b7b1',
  'Jejunum and ileum: ~6 m of mobile bowel on a mesentery, mostly central and left (jejunum) / right lower (ileum) abdomen.',
  'เจจูนัมและไอเลียม ยาวประมาณ 6 เมตร แขวนด้วยเยื่อแขวนลำไส้ อยู่กลางท้องและซ้าย (เจจูนัม) / ขวาล่าง (ไอเลียม)');
add(19, 'duodenum', 'Duodenum', 'ลำไส้เล็กส่วนต้น', 'digestive', '#f0b27a',
  'C-shaped first part of the small bowel (~25 cm), mostly retroperitoneal, curving around the pancreatic head.',
  'ส่วนแรกของลำไส้เล็กรูปตัว C ยาวราว 25 ซม. ส่วนใหญ่อยู่หลังเยื่อบุช่องท้อง โค้งรอบหัวตับอ่อน');
add(20, 'colon', 'Colon', 'ลำไส้ใหญ่', 'digestive', '#c0a36e',
  'Large bowel framing the abdomen: caecum, ascending, transverse, descending and sigmoid colon; contains gas and stool.',
  'ลำไส้ใหญ่ล้อมรอบช่องท้อง ได้แก่ ซีกัม ขาขึ้น ขวาง ขาลง และซิกมอยด์ ภายในมีลมและอุจจาระ');
add(21, 'urinary_bladder', 'Urinary bladder', 'กระเพาะปัสสาวะ', 'urogenital', '#f9e79f',
  'Hollow muscular reservoir in the pelvis behind the pubic symphysis; fluid density when distended.',
  'ถุงกล้ามเนื้อกลวงในเชิงกรานหลังกระดูกหัวหน่าว เมื่อขยายจะมีความหนาแน่นเท่าน้ำ');
add(22, 'prostate', 'Prostate', 'ต่อมลูกหมาก', 'urogenital', '#bb8fce',
  'Walnut-sized gland below the male bladder surrounding the proximal urethra.',
  'ต่อมขนาดเท่าลูกวอลนัทอยู่ใต้กระเพาะปัสสาวะเพศชาย ล้อมรอบท่อปัสสาวะส่วนต้น');
add(23, 'kidney_cyst_left', 'Left kidney cyst', 'ถุงน้ำที่ไตซ้าย', 'urogenital', '#f7dc6f',
  'Fluid-filled renal cyst (finding, not normal anatomy); water density ~0–20 HU.',
  'ถุงน้ำในไต (เป็นสิ่งตรวจพบ ไม่ใช่กายวิภาคปกติ) ความหนาแน่นเท่าน้ำประมาณ 0–20 HU');
add(24, 'kidney_cyst_right', 'Right kidney cyst', 'ถุงน้ำที่ไตขวา', 'urogenital', '#f4d03f',
  'Fluid-filled renal cyst (finding, not normal anatomy); water density ~0–20 HU.',
  'ถุงน้ำในไต (เป็นสิ่งตรวจพบ ไม่ใช่กายวิภาคปกติ) ความหนาแน่นเท่าน้ำประมาณ 0–20 HU');

// ---- Spine ----
add(25, 'sacrum', 'Sacrum', 'กระดูกกระเบนเหน็บ', 'skeletal', '#e6d3a3',
  'Triangular bone of five fused sacral vertebrae forming the posterior pelvic wall; articulates with the ilia (SI joints).',
  'กระดูกรูปสามเหลี่ยมจากกระดูกสันหลังส่วนกระเบนเหน็บ 5 ชิ้นเชื่อมกัน เป็นผนังหลังของเชิงกราน ต่อกับกระดูกปีกสะโพก (ข้อต่อ SI)');
add(26, 'vertebrae_S1', 'S1 vertebra', 'กระดูกสันหลัง S1', 'skeletal', '#efe0b9',
  'First sacral segment; its superior endplate forms the lumbosacral junction with L5.',
  'ปล้องแรกของกระดูกกระเบนเหน็บ ผิวบนต่อกับ L5 เป็นรอยต่อเอว-กระเบนเหน็บ');
const vert = [
  ['L5', 27], ['L4', 28], ['L3', 29], ['L2', 30], ['L1', 31],
  ['T12', 32], ['T11', 33], ['T10', 34], ['T9', 35], ['T8', 36], ['T7', 37], ['T6', 38], ['T5', 39], ['T4', 40], ['T3', 41], ['T2', 42], ['T1', 43],
  ['C7', 44], ['C6', 45], ['C5', 46], ['C4', 47], ['C3', 48], ['C2', 49], ['C1', 50],
];
const vertNote = {
  L1: ['Landmark level: conus medullaris tip, transpyloric plane, renal hila and pancreatic neck lie near L1.',
    'ระดับสำคัญ: ปลายไขสันหลัง (conus) ระนาบทรานส์ไพลอริก ขั้วไต และคอตับอ่อนอยู่ใกล้ระดับ L1'],
  L4: ['Iliac crests (supracristal plane) and aortic bifurcation lie near L4.', 'ยอดกระดูกปีกสะโพกและจุดแยกของหลอดเลือดแดงใหญ่อยู่ใกล้ระดับ L4'],
  T12: ['Last thoracic vertebra; carries rib 12; aortic hiatus of the diaphragm.', 'กระดูกสันหลังอกชิ้นสุดท้าย รับซี่โครงที่ 12 เป็นระดับช่องผ่านหลอดเลือดแดงใหญ่ของกะบังลม'],
  T10: ['Oesophageal hiatus of the diaphragm at about T10.', 'ช่องผ่านหลอดอาหารของกะบังลมอยู่ประมาณระดับ T10'],
  T8: ['IVC passes the diaphragm (caval opening) at about T8.', 'หลอดเลือดดำใหญ่ส่วนล่างผ่านกะบังลมที่ประมาณระดับ T8'],
  T4: ['Sternal angle plane (T4/T5): carina, start/end of aortic arch.', 'ระนาบมุมกระดูกอก (T4/T5): จุดแยกหลอดลม จุดเริ่ม/สิ้นสุดโค้งเอออร์ตา'],
  C7: ['Vertebra prominens – most prominent spinous process at the base of the neck.', 'กระดูกสันหลังที่มีปุ่มหนามเด่นที่สุดที่ฐานคอ'],
  C2: ['Axis – has the dens (odontoid process) around which C1 rotates.', 'Axis มีเดือย dens ให้ C1 หมุนรอบ'],
  C1: ['Atlas – ring-shaped, no vertebral body; supports the skull.', 'Atlas เป็นวงแหวน ไม่มีตัวกระดูก รองรับกะโหลกศีรษะ'],
};
const regionName = { L: ['lumbar', 'ส่วนเอว'], T: ['thoracic', 'ส่วนอก'], C: ['cervical', 'ส่วนคอ'] };
vert.forEach(([n, id], idx) => {
  const r = regionName[n[0]];
  // ivory → light gold gradient
  const t = idx / (vert.length - 1);
  const c = mix('#f3e5c0', '#d4b483', t);
  const note = vertNote[n] || ['', ''];
  add(id, `vertebrae_${n}`, `${n} vertebra`, `กระดูกสันหลัง ${n}`, 'skeletal', c,
    `${cap(r[0])} vertebra ${n}. ${note[0]}`.trim(), `กระดูกสันหลัง${r[1]}ชิ้น ${n} ${note[1]}`.trim());
});

// ---- Cardiovascular ----
add(51, 'heart', 'Heart', 'หัวใจ', 'cardiovascular', '#c0392b',
  'Four-chambered muscular pump in the middle mediastinum, enclosed by the pericardium.',
  'อวัยวะกล้ามเนื้อสูบฉีดเลือด 4 ห้อง อยู่ในช่องกลางทรวงอกส่วนกลาง หุ้มด้วยเยื่อหุ้มหัวใจ');
add(52, 'aorta', 'Aorta', 'หลอดเลือดแดงใหญ่เอออร์ตา', 'cardiovascular', '#e74c3c',
  'Main systemic artery: ascending aorta, arch, descending thoracic and abdominal aorta down to the bifurcation at L4.',
  'หลอดเลือดแดงหลักของร่างกาย: ส่วนขึ้น โค้ง ส่วนลงในอก และในช่องท้องจนแยกที่ระดับ L4');
add(53, 'pulmonary_vein', 'Pulmonary veins', 'หลอดเลือดดำปอด', 'cardiovascular', '#a93226',
  'Carry oxygenated blood from the lungs to the left atrium (usually four).',
  'นำเลือดแดงจากปอดกลับเข้าหัวใจห้องบนซ้าย (ปกติมี 4 เส้น)');
add(54, 'brachiocephalic_trunk', 'Brachiocephalic trunk', 'หลอดเลือดแดงแบรคิโอเซฟาลิก', 'cardiovascular', '#ec7063',
  'First branch of the aortic arch; divides into right subclavian and right common carotid arteries.',
  'แขนงแรกของโค้งเอออร์ตา แยกเป็นหลอดเลือดแดงใต้ไหปลาร้าขวาและแคโรติดร่วมขวา');
add(55, 'subclavian_artery_right', 'Right subclavian artery', 'หลอดเลือดแดงใต้ไหปลาร้าขวา', 'cardiovascular', '#f1948a',
  'Arises from the brachiocephalic trunk; supplies the right arm and gives the vertebral artery.',
  'แยกจากหลอดเลือดแดงแบรคิโอเซฟาลิก เลี้ยงแขนขวาและให้แขนงหลอดเลือดแดงเวอร์ทีบรัล');
add(56, 'subclavian_artery_left', 'Left subclavian artery', 'หลอดเลือดแดงใต้ไหปลาร้าซ้าย', 'cardiovascular', '#f5b7b1',
  'Third branch of the aortic arch; supplies the left arm.',
  'แขนงที่สามของโค้งเอออร์ตา เลี้ยงแขนซ้าย');
add(57, 'common_carotid_artery_right', 'Right common carotid artery', 'หลอดเลือดแดงแคโรติดร่วมขวา', 'cardiovascular', '#cd6155',
  'Arises from the brachiocephalic trunk; ascends the neck and bifurcates at C3–C4.',
  'แยกจากหลอดเลือดแดงแบรคิโอเซฟาลิก ขึ้นไปที่คอและแยกแขนงที่ระดับ C3–C4');
add(58, 'common_carotid_artery_left', 'Left common carotid artery', 'หลอดเลือดแดงแคโรติดร่วมซ้าย', 'cardiovascular', '#d98880',
  'Second branch of the aortic arch; ascends the neck in the carotid sheath.',
  'แขนงที่สองของโค้งเอออร์ตา ขึ้นไปที่คอในปลอกแคโรติด');
add(59, 'brachiocephalic_vein_left', 'Left brachiocephalic vein', 'หลอดเลือดดำแบรคิโอเซฟาลิกซ้าย', 'cardiovascular', '#5b7db1',
  'Crosses anterior to the arch branches to join the right one, forming the SVC.',
  'พาดผ่านด้านหน้าแขนงของโค้งเอออร์ตาไปรวมกับเส้นขวาเป็นหลอดเลือดดำใหญ่ส่วนบน');
add(60, 'brachiocephalic_vein_right', 'Right brachiocephalic vein', 'หลอดเลือดดำแบรคิโอเซฟาลิกขวา', 'cardiovascular', '#6c8ebf',
  'Short vertical vein formed by the right internal jugular and subclavian veins.',
  'หลอดเลือดดำสั้นแนวตั้ง เกิดจากหลอดเลือดดำจูกูลาร์ภายในและใต้ไหปลาร้าขวารวมกัน');
add(61, 'atrial_appendage_left', 'Left atrial appendage', 'ติ่งหัวใจห้องบนซ้าย', 'cardiovascular', '#922b21',
  'Ear-shaped pouch of the left atrium; common site of thrombus in atrial fibrillation.',
  'ถุงรูปหูของหัวใจห้องบนซ้าย เป็นตำแหน่งที่พบลิ่มเลือดบ่อยในภาวะหัวใจห้องบนสั่นพลิ้ว');
add(62, 'superior_vena_cava', 'Superior vena cava', 'หลอดเลือดดำใหญ่ส่วนบน', 'cardiovascular', '#3e64a8',
  'Returns blood from head, neck and arms to the right atrium; right of the ascending aorta.',
  'นำเลือดจากศีรษะ คอ และแขนกลับสู่หัวใจห้องบนขวา อยู่ด้านขวาของเอออร์ตาส่วนขึ้น');
add(63, 'inferior_vena_cava', 'Inferior vena cava', 'หลอดเลือดดำใหญ่ส่วนล่าง', 'cardiovascular', '#2e4f8f',
  'Largest vein; runs right of the aorta, behind the liver, to the right atrium.',
  'หลอดเลือดดำที่ใหญ่ที่สุด อยู่ขวาของเอออร์ตา ผ่านหลังตับไปหัวใจห้องบนขวา');
add(64, 'portal_vein_and_splenic_vein', 'Portal & splenic vein', 'หลอดเลือดดำพอร์ทัลและม้าม', 'cardiovascular', '#7d3c98',
  'Splenic vein runs behind the pancreas and joins the SMV behind the pancreatic neck to form the portal vein to the liver.',
  'หลอดเลือดดำม้ามวิ่งหลังตับอ่อนแล้วรวมกับ SMV หลังคอตับอ่อนเป็นหลอดเลือดดำพอร์ทัลเข้าตับ');
add(65, 'iliac_artery_left', 'Left common iliac artery', 'หลอดเลือดแดงอิเลียกซ้าย', 'cardiovascular', '#e6705a',
  'Terminal branch of the aorta supplying the pelvis and left leg.', 'แขนงปลายของเอออร์ตา เลี้ยงเชิงกรานและขาซ้าย');
add(66, 'iliac_artery_right', 'Right common iliac artery', 'หลอดเลือดแดงอิเลียกขวา', 'cardiovascular', '#e65a4a',
  'Terminal branch of the aorta supplying the pelvis and right leg.', 'แขนงปลายของเอออร์ตา เลี้ยงเชิงกรานและขาขวา');
add(67, 'iliac_vena_left', 'Left common iliac vein', 'หลอดเลือดดำอิเลียกซ้าย', 'cardiovascular', '#4a6fb5',
  'Drains the left leg and pelvis; joins the right to form the IVC at L5.', 'รับเลือดจากขาซ้ายและเชิงกราน รวมกับเส้นขวาเป็น IVC ที่ระดับ L5');
add(68, 'iliac_vena_right', 'Right common iliac vein', 'หลอดเลือดดำอิเลียกขวา', 'cardiovascular', '#3d5fa0',
  'Drains the right leg and pelvis; joins the left to form the IVC at L5.', 'รับเลือดจากขาขวาและเชิงกราน รวมกับเส้นซ้ายเป็น IVC ที่ระดับ L5');

// ---- Appendicular skeleton ----
const bone = (id, key, en, th, c, de, dt) => add(id, key, en, th, 'skeletal', c, de, dt);
bone(69, 'humerus_left', 'Left humerus', 'กระดูกต้นแขนซ้าย', '#e8dcc2', 'Long bone of the upper arm.', 'กระดูกยาวของต้นแขน');
bone(70, 'humerus_right', 'Right humerus', 'กระดูกต้นแขนขวา', '#e0d2b4', 'Long bone of the upper arm.', 'กระดูกยาวของต้นแขน');
bone(71, 'scapula_left', 'Left scapula', 'กระดูกสะบักซ้าย', '#d8c7a0', 'Flat triangular shoulder-blade bone on the posterior chest wall.', 'กระดูกแบนรูปสามเหลี่ยมบนผนังทรวงอกด้านหลัง');
bone(72, 'scapula_right', 'Right scapula', 'กระดูกสะบักขวา', '#d2bf95', 'Flat triangular shoulder-blade bone on the posterior chest wall.', 'กระดูกแบนรูปสามเหลี่ยมบนผนังทรวงอกด้านหลัง');
bone(73, 'clavicula_left', 'Left clavicle', 'กระดูกไหปลาร้าซ้าย', '#e5d5a8', 'S-shaped strut between the sternum and the acromion.', 'กระดูกรูปตัว S ค้ำระหว่างกระดูกอกกับปุ่มอะโครเมียน');
bone(74, 'clavicula_right', 'Right clavicle', 'กระดูกไหปลาร้าขวา', '#dccb9b', 'S-shaped strut between the sternum and the acromion.', 'กระดูกรูปตัว S ค้ำระหว่างกระดูกอกกับปุ่มอะโครเมียน');
bone(75, 'femur_left', 'Left femur', 'กระดูกต้นขาซ้าย', '#eadfc8', 'Longest bone; head articulates with the acetabulum at the hip.', 'กระดูกที่ยาวที่สุด หัวกระดูกต่อกับเบ้าสะโพก');
bone(76, 'femur_right', 'Right femur', 'กระดูกต้นขาขวา', '#e3d6bb', 'Longest bone; head articulates with the acetabulum at the hip.', 'กระดูกที่ยาวที่สุด หัวกระดูกต่อกับเบ้าสะโพก');
bone(77, 'hip_left', 'Left hip bone', 'กระดูกสะโพกซ้าย', '#dcc9a3', 'Os coxae: fused ilium, ischium and pubis.', 'กระดูกสะโพก (os coxae) เกิดจากกระดูกปีกสะโพก กระดูกก้นกบนั่ง และกระดูกหัวหน่าวเชื่อมกัน');
bone(78, 'hip_right', 'Right hip bone', 'กระดูกสะโพกขวา', '#d5c096', 'Os coxae: fused ilium, ischium and pubis.', 'กระดูกสะโพก (os coxae) เกิดจากกระดูกปีกสะโพก กระดูกก้นกบนั่ง และกระดูกหัวหน่าวเชื่อมกัน');

// ---- Nervous ----
add(79, 'spinal_cord', 'Spinal cord', 'ไขสันหลัง', 'nervous', '#f7c873',
  'Central nervous tissue inside the vertebral canal, ending as the conus medullaris near L1–L2.',
  'เนื้อเยื่อประสาทส่วนกลางในช่องกระดูกสันหลัง สิ้นสุดเป็นโคนัสเมดัลลาริสที่ระดับ L1–L2');

// ---- Muscles ----
const mus = (id, key, en, th, c, de, dt) => add(id, key, en, th, 'muscular', c, de, dt);
mus(80, 'gluteus_maximus_left', 'Left gluteus maximus', 'กล้ามเนื้อก้นมัดใหญ่ซ้าย', '#b03a48', 'Largest buttock muscle; extends and laterally rotates the hip.', 'กล้ามเนื้อก้นที่ใหญ่ที่สุด เหยียดและหมุนสะโพกออกด้านนอก');
mus(81, 'gluteus_maximus_right', 'Right gluteus maximus', 'กล้ามเนื้อก้นมัดใหญ่ขวา', '#a83242', 'Largest buttock muscle; extends and laterally rotates the hip.', 'กล้ามเนื้อก้นที่ใหญ่ที่สุด เหยียดและหมุนสะโพกออกด้านนอก');
mus(82, 'gluteus_medius_left', 'Left gluteus medius', 'กล้ามเนื้อก้นมัดกลางซ้าย', '#c25b5b', 'Hip abductor; stabilises the pelvis when walking.', 'กางสะโพก ช่วยทรงตัวเชิงกรานขณะเดิน');
mus(83, 'gluteus_medius_right', 'Right gluteus medius', 'กล้ามเนื้อก้นมัดกลางขวา', '#b95252', 'Hip abductor; stabilises the pelvis when walking.', 'กางสะโพก ช่วยทรงตัวเชิงกรานขณะเดิน');
mus(84, 'gluteus_minimus_left', 'Left gluteus minimus', 'กล้ามเนื้อก้นมัดเล็กซ้าย', '#d47a6a', 'Deepest gluteal muscle; hip abductor and medial rotator.', 'กล้ามเนื้อก้นชั้นลึกที่สุด กางและหมุนสะโพกเข้าด้านใน');
mus(85, 'gluteus_minimus_right', 'Right gluteus minimus', 'กล้ามเนื้อก้นมัดเล็กขวา', '#cc7062', 'Deepest gluteal muscle; hip abductor and medial rotator.', 'กล้ามเนื้อก้นชั้นลึกที่สุด กางและหมุนสะโพกเข้าด้านใน');
mus(86, 'autochthon_left', 'Left erector spinae (autochthonous)', 'กล้ามเนื้อหลังแท้ซ้าย', '#a0522d', 'Deep back muscles alongside the spine; extend and stabilise the vertebral column.', 'กล้ามเนื้อหลังชั้นลึกขนานกระดูกสันหลัง ทำหน้าที่เหยียดและพยุงกระดูกสันหลัง');
mus(87, 'autochthon_right', 'Right erector spinae (autochthonous)', 'กล้ามเนื้อหลังแท้ขวา', '#96492a', 'Deep back muscles alongside the spine; extend and stabilise the vertebral column.', 'กล้ามเนื้อหลังชั้นลึกขนานกระดูกสันหลัง ทำหน้าที่เหยียดและพยุงกระดูกสันหลัง');
mus(88, 'iliopsoas_left', 'Left iliopsoas', 'กล้ามเนื้ออิลิโอโซแอสซ้าย', '#cd5c5c', 'Psoas major + iliacus: main hip flexor, running beside the lumbar spine to the lesser trochanter.', 'กล้ามเนื้อโซแอสเมเจอร์รวมอิลิแอคัส งอสะโพกหลัก วิ่งข้างกระดูกสันหลังเอวไปเกาะที่ปุ่ม lesser trochanter');
mus(89, 'iliopsoas_right', 'Right iliopsoas', 'กล้ามเนื้ออิลิโอโซแอสขวา', '#c45252', 'Psoas major + iliacus: main hip flexor, running beside the lumbar spine to the lesser trochanter.', 'กล้ามเนื้อโซแอสเมเจอร์รวมอิลิแอคัส งอสะโพกหลัก วิ่งข้างกระดูกสันหลังเอวไปเกาะที่ปุ่ม lesser trochanter');

add(90, 'brain', 'Brain', 'สมอง', 'nervous', '#f5cba7',
  'Cerebrum, cerebellum and brainstem within the cranial cavity.', 'สมองใหญ่ สมองน้อย และก้านสมองภายในโพรงกะโหลก');
bone(91, 'skull', 'Skull', 'กะโหลกศีรษะ', '#f0e6d2', 'Cranial and facial bones protecting the brain.', 'กระดูกกะโหลกและใบหน้าที่ปกป้องสมอง');

// ---- Ribs ----
for (const side of ['left', 'right']) {
  for (let n = 1; n <= 12; n++) {
    const id = (side === 'left' ? 91 : 103) + n;
    const kind = n <= 7 ? ['true rib (attaches to the sternum via its own costal cartilage)', 'ซี่โครงแท้ (ต่อกับกระดูกอกด้วยกระดูกอ่อนของตัวเอง)']
      : n <= 10 ? ['false rib (cartilage joins the costal margin)', 'ซี่โครงเทียม (กระดูกอ่อนไปรวมที่ขอบซี่โครง)']
        : ['floating rib (no anterior attachment)', 'ซี่โครงลอย (ไม่มีจุดเกาะด้านหน้า)'];
    const t = (n - 1) / 11;
    const c = side === 'left' ? mix('#f6e7c1', '#c9a96e', t) : mix('#efe3c8', '#bfa37a', t);
    add(id, `rib_${side}_${n}`, `${cap(side)} rib ${n}`, `ซี่โครง${side === 'left' ? 'ซ้าย' : 'ขวา'}ซี่ที่ ${n}`, 'skeletal', c,
      `${ordinal(n)} ${side} rib – ${kind[0]}.`, `ซี่โครง${side === 'left' ? 'ซ้าย' : 'ขวา'}ซี่ที่ ${n} – ${kind[1]}`);
  }
}
bone(116, 'sternum', 'Sternum', 'กระดูกอก', '#f2e2b6', 'Breastbone: manubrium, body and xiphoid process.', 'กระดูกอก ประกอบด้วยแมนูเบรียม ตัวกระดูกอก และลิ้นปี่ (xiphoid)');
bone(117, 'costal_cartilages', 'Costal cartilages', 'กระดูกอ่อนซี่โครง', '#a3e4d7', 'Hyaline cartilage joining ribs to the sternum; may calcify with age.', 'กระดูกอ่อนใสเชื่อมซี่โครงกับกระดูกอก อาจมีหินปูนเกาะเมื่ออายุมากขึ้น');

// ---- helpers ----
function cap(s) { return s[0].toUpperCase() + s.slice(1); }
function ordinal(n) { return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'); }
function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

const systems = [
  { id: 'skeletal', en: 'Skeletal', th: 'ระบบกระดูก' },
  { id: 'muscular', en: 'Muscular', th: 'ระบบกล้ามเนื้อ' },
  { id: 'cardiovascular', en: 'Cardiovascular', th: 'ระบบหัวใจและหลอดเลือด' },
  { id: 'respiratory', en: 'Respiratory', th: 'ระบบทางเดินหายใจ' },
  { id: 'digestive', en: 'Digestive', th: 'ระบบทางเดินอาหาร' },
  { id: 'urogenital', en: 'Urogenital', th: 'ระบบสืบพันธุ์และปัสสาวะ' },
  { id: 'nervous', en: 'Nervous', th: 'ระบบประสาท' },
  { id: 'endocrine', en: 'Endocrine', th: 'ระบบต่อมไร้ท่อ' },
  { id: 'lymphatic', en: 'Lymphatic / immune', th: 'ระบบน้ำเหลืองและภูมิคุ้มกัน' },
];

L.sort((a, b) => a[0] - b[0]);
if (L.length !== 117 || L.some((l, i) => l[0] !== i + 1)) throw new Error('label ids must be 1..117, got ' + L.length);
const labels = L.map(([id, key, en, th, system, color, descEn, descTh]) => ({
  id, key, name: { en, th }, system, color, description: { en: descEn, th: descTh },
}));
const out = {
  name: 'TotalSegmentator (total, v2)',
  source: 'https://github.com/wasserth/TotalSegmentator',
  systems,
  labels,
};
writeFileSync(new URL('../public/datasets/totalsegmentator/labels.json', import.meta.url), JSON.stringify(out, null, 1));
console.log('wrote', labels.length, 'labels');
