const { jsPDF } = require('jspdf');
const fs = require('fs');
const E = require('../src/engine.js');
const biz = { name:'Lakshmi Agency', addr1:'59/29,Arunachalam 2nd Street', addr2:'Nandeeswaran Temple, Arakkonam-631001', addr3:'Ranipet Dist ,Tamil Nadu',
  email:'senthil.ajj@gmail.com', phone:'04177-233374', cell:'9442200277', gstin:'33JWBPS5979A1Z7', pan:'JWBPS5979A', stateName:'Tamil Nadu',
  bankName:'IndusInd Bank', bankAc:'652000011731', bankIfsc:'INDB0001340', bankBranch:'Arakkonam', footer:'Suppliers Of : Fly Ash & RAW MATERIALS AND TRANSPORT', qtyLabel:'MT' };
const inv = { no:'3008', date:'2026-11-05', dcNo:'5106', poNo:'AKM/PUR/2388/26-27', poDate:'2026-11-03', vehicleNo:'TN23BQ3193',
  buyer:{ name:'Ramco Industries Limited', addr:'survey NO 409,410 ,\nWinterpet, Ammanur village,\nArakkonam,Ranipet-631005', pan:'AAACR5284J', gstin:'33AAACR5284J1Z9' },
  items:[{ hsn:'32149010', desc:'ACRYLIC PUTTY PASTE 25KG BAG', rate:'765', qty:'120', gst:'18' }], taxMode:'auto', schemesDisc:'', otherDisc:'', roundOff:true };
const logo = { data: fs.readFileSync('../src/logo.b64','utf8'), w:288, h:252 };
const doc = new jsPDF({ unit:'mm', format:'a4', compress:true });
console.log('fonts registered:', E.registerFonts(doc, fs.readFileSync('../fonts/Carlito-Regular.b64','utf8'), fs.readFileSync('../fonts/Carlito-Bold.b64','utf8')));
const L = E.layout(inv, biz, { logo }, E.pdfMeasure(doc));
E.toPDF(doc, L);
fs.writeFileSync('out.pdf', Buffer.from(doc.output('arraybuffer')));
fs.writeFileSync('out.svg', E.toSVG(L));
console.log(JSON.stringify(L.totals), L.overflow);
// arithmetic checks
const t = L.totals;
console.assert(t.amount===91800 && t.cgst===8262 && t.sgst===8262 && t.gross===108324 && t.net===108324, 'totals mismatch');
console.log(E.amountWords(108324)); console.log(E.amountWords(1234567.5)); console.log(E.amountWords(100005)); console.log(E.amountWords(20000000));
// inter-state + rounding + many rows
const inv2 = JSON.parse(JSON.stringify(inv)); inv2.buyer.gstin='29AAACR5284J1Z9'; inv2.items=[{hsn:'26219000',desc:'FLY ASH',rate:'412.35',qty:'31.275',gst:'5'}]; inv2.otherDisc='10';
console.log(JSON.stringify(E.compute(inv2,biz)));
