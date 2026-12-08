import { r as React, j as jsx } from '../vendor-react-DCUvmuBu.js';
import { e as api } from '../index-BjXGGWCT.js?v=20261120-currency-v1';

const css = `.booking-card{max-width:1000px;margin-top:20px;background:#fffaf1;border:1px solid #dfcfb2;border-radius:16px;overflow:hidden;color:#174a34}.booking-card *{box-sizing:border-box}.booking-hero{display:flex;gap:16px;align-items:center;background:#e9f3ea;padding:24px;border-bottom:1px solid #d8e6d8}.booking-hero-icon{display:grid;place-items:center;width:60px;height:60px;border-radius:14px;background:white;font-size:32px}.booking-hero h1{margin:0;font-size:24px}.booking-hero p{margin:5px 0 0;color:#607365;font-size:14px}.booking-form{padding:24px}.booking-form h2{font-size:17px;margin:0 0 14px}.booking-section+.booking-section{margin-top:24px;padding-top:24px;border-top:1px solid #eadfce}.booking-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.booking-field{display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600}.booking-field input,.booking-field select,.booking-field textarea{box-sizing:border-box;width:100%;min-width:0;padding:10px 12px;border:1px solid #d9cfbd;border-radius:8px;background:white;color:#233b2c;font:inherit;font-weight:400}.booking-field input:focus,.booking-field select:focus,.booking-field textarea:focus{outline:2px solid #6aad86;outline-offset:1px}.booking-wide{grid-column:1/-1}.booking-notice{margin-top:24px;padding:14px;border-radius:8px;background:#f4e9d3;color:#6d5734;font-size:13px;line-height:1.6}.booking-reset{margin-top:16px;padding:10px 16px;border:1px solid #174a34;border-radius:8px;background:white;color:#174a34;cursor:pointer;font-weight:600}@media(max-width:600px){.booking-grid{grid-template-columns:1fr}.booking-wide{grid-column:auto}.booking-hero,.booking-form{padding:18px}.booking-hero h1{font-size:20px}}`;

const Translation = React.createContext(value=>value);
function Field({label,name,type='text',placeholder,required=false,min,wide=false,choices}) {
  const t = React.useContext(Translation);
  const props = {name,placeholder:placeholder ? t(placeholder) : undefined,required,min};
  const control = type === 'select' ? jsx.jsxs('select',{...props,defaultValue:'',children:[jsx.jsx('option',{value:'',children:t('เลือก')}),...choices.map(value=>jsx.jsx('option',{value,children:t(value)},value))]}) : type === 'textarea' ? jsx.jsx('textarea',{...props,rows:3}) : jsx.jsx('input',{...props,type});
  return jsx.jsxs('label',{className:`booking-field${wide?' booking-wide':''}`,children:[jsx.jsxs('span',{children:[t(label),required?' *':'']}),control]});
}
function ChoiceField({label,name,placeholder,required=false,items=[],value,onChange,onAdd,addDisabled=false}) {
  const t = React.useContext(Translation);
  const [manual,setManual] = React.useState(false);
  const [newName,setNewName]=React.useState(''),[saving,setSaving]=React.useState(false),[error,setError]=React.useState('');
  async function add(){
    const text=newName.trim(); if(!text||saving||addDisabled)return;
    const existing=items.find(item=>item.name.localeCompare(text,undefined,{sensitivity:'accent'})===0);
    if(existing){setManual(false);onChange(existing.name);setNewName('');setError('');return}
    setSaving(true);setError('');
    try{const name=await onAdd(text);setManual(false);onChange(name);setNewName('')}
    catch{setError('เพิ่มข้อมูลไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อ')}
    finally{setSaving(false)}
  }
  return jsx.jsxs('label',{className:'booking-field',children:[
    jsx.jsxs('span',{children:[t(label),required?' *':'']}),
    jsx.jsxs('select',{name:manual?undefined:name,value:manual?'__manual__':value,required,onChange:event=>{const isManual=event.target.value==='__manual__';setManual(isManual);onChange(isManual?'':event.target.value)},children:[
      jsx.jsx('option',{value:'',children:t('เลือก')}),
      ...items.map(item=>jsx.jsx('option',{value:item.name,children:item.name},item.id)),
      jsx.jsx('option',{value:'__manual__',children:t('ระบุเอง')})
    ]}),
    manual&&jsx.jsx('input',{name,placeholder:t(placeholder),required,maxLength:200,value,onChange:event=>onChange(event.target.value)}),
    onAdd&&jsx.jsxs('span',{style:{display:'flex',gap:6},children:[
      jsx.jsx('input',{'aria-label':`${t('เพิ่มตัวเลือก')} ${t(label)}`,value:newName,disabled:addDisabled,maxLength:120,placeholder:t(addDisabled?'เลือกต้นทางหรือปลายทางก่อน':'พิมพ์ชื่อเพื่อเพิ่ม'),onChange:event=>setNewName(event.target.value),onKeyDown:event=>{if(event.key==='Enter'){event.preventDefault();add()}}}),
      jsx.jsx('button',{type:'button',disabled:addDisabled||saving||!newName.trim(),onClick:add,style:{border:'1px solid #174a34',borderRadius:8,background:'#174a34',color:'white',padding:'8px 12px'},children:t(saving?'กำลังบันทึก…':'เพิ่ม')})
    ]}),
    error&&jsx.jsx('span',{role:'alert',style:{color:'#a32018'},children:t(error)})
  ]});
}

export function BookingForm({selected,options,icons,restaurantId,busType,t,locations,locationsError,addLocation}) {
  const index=options.indexOf(selected), taxi=index===3, tour=index===2, international=index===4;
  const [origin,setOrigin]=React.useState(''),[destination,setDestination]=React.useState(''),[originStation,setOriginStation]=React.useState(''),[destinationStation,setDestinationStation]=React.useState('');
  const countries=locations?.countries||[], stations=locations?.stations||[];
  const forPlace=place=>stations.filter(station=>station.country_id===countries.find(country=>country.name===place)?.id);
  const [bookings,setBookings]=React.useState([]), [status,setStatus]=React.useState(''), [busy,setBusy]=React.useState(false), [loadError,setLoadError]=React.useState(false);
  const refresh=React.useCallback(async()=>{if(!restaurantId)return;try{const data=await api(`/api/restaurants/${restaurantId}/car-bookings`);setBookings(data.bookings||[]);setLoadError(false)}catch{setLoadError(true)}},[restaurantId]);
  React.useEffect(()=>{refresh()},[refresh]);
  async function submit(event){event.preventDefault();if(busy||!restaurantId)return;const form=event.currentTarget;const details=Object.fromEntries(new FormData(form).entries());if(details.trip_type==='ไป-กลับ'&&(!details.return_date||details.return_date<details.departure_date)){setStatus('กรุณาระบุวันเดินทางกลับให้ตรงกับแผนการเดินทาง');return}setBusy(true);setStatus('');try{await api(`/api/restaurants/${restaurantId}/car-bookings`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({booking_type:selected,details})});form.reset();setStatus('บันทึกคำขอจองแล้ว รอการดำเนินการ');await refresh()}catch{setStatus('บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')}finally{setBusy(false)}}
  return jsx.jsx(Translation.Provider,{value:t,children:jsx.jsxs('article',{className:'booking-card',children:[
    jsx.jsx('style',{children:css}),
    jsx.jsxs('header',{className:'booking-hero',children:[jsx.jsx('span',{className:'booking-hero-icon','aria-hidden':true,children:icons[index]}),jsx.jsxs('div',{children:[jsx.jsx('h1',{children:t(index===0?'รถโดยสารภายในประเทศ':selected)}),jsx.jsx('p',{children:t('กรอกรายละเอียดการเดินทางและข้อมูลผู้ติดต่อ')})]})]}),
    jsx.jsxs('form',{key:selected,className:'booking-form',onSubmit:submit,onReset:()=>{setOrigin('');setDestination('');setOriginStation('');setDestinationStation('')},children:[
      index===0&&jsx.jsx('input',{type:'hidden',name:'bus_type',value:busType}),
      jsx.jsxs('section',{className:'booking-section',children:[jsx.jsx('h2',{children:t('ข้อมูลการเดินทาง')}),jsx.jsxs('div',{className:'booking-grid',children:[
        international&&jsx.jsx(Field,{label:'ประเทศต้นทาง',name:'origin_country',placeholder:'เช่น ลาว',required:true}),
        international&&jsx.jsx(Field,{label:'ประเทศปลายทาง',name:'destination_country',placeholder:'เช่น ไทย',required:true}),
        index===0?jsx.jsx(ChoiceField,{label:'ต้นทาง',name:'origin',placeholder:'ระบุสถานที่หรือสถานีต้นทาง',required:true,items:countries,onAdd:name=>addLocation(name),value:origin,onChange:value=>{setOrigin(value);setOriginStation('')}}):jsx.jsx(Field,{label:taxi||index===1?'จุดรับ':'ต้นทาง',name:'origin',placeholder:'ระบุสถานที่หรือสถานีต้นทาง',required:true}),
        index===0?jsx.jsx(ChoiceField,{label:'ปลายทาง',name:'destination',placeholder:'ระบุสถานที่หรือสถานีปลายทาง',required:true,items:countries,onAdd:name=>addLocation(name),value:destination,onChange:value=>{setDestination(value);setDestinationStation('')}}):jsx.jsx(Field,{label:taxi||index===1?'จุดส่ง':'ปลายทาง',name:'destination',placeholder:'ระบุสถานที่หรือสถานีปลายทาง',required:true}),
        index===0&&jsx.jsx(ChoiceField,{key:'origin-'+origin,label:'สถานีขึ้นรถ',name:'origin_station',placeholder:'ระบุสถานีขึ้นรถ',items:forPlace(origin),onAdd:name=>addLocation(name,origin),addDisabled:!countries.some(item=>item.name===origin),value:originStation,onChange:setOriginStation}),
        index===0&&jsx.jsx(ChoiceField,{key:'destination-'+destination,label:'สถานีลงรถ',name:'destination_station',placeholder:'ระบุสถานีลงรถ',items:forPlace(destination),onAdd:name=>addLocation(name,destination),addDisabled:!countries.some(item=>item.name===destination),value:destinationStation,onChange:setDestinationStation}),
        index===0&&locationsError&&jsx.jsx('p',{className:'booking-wide',role:'alert',children:t('โหลดข้อมูลประเทศและสถานีไม่สำเร็จ')}),
        jsx.jsx(Field,{label:'วันที่เดินทาง',name:'departure_date',type:'date',required:true}),
        jsx.jsx(Field,{label:taxi?'เวลารับ':'เวลาเดินทางที่ต้องการ',name:'departure_time',type:'time',required:true}),
        jsx.jsx(Field,{label:'จำนวนผู้โดยสาร',name:'passengers',type:'number',min:1,placeholder:'จำนวนคน',required:true}),
        index===0&&jsx.jsx(Field,{label:'จำนวนเด็กอายุไม่เกิน 5 ปีที่เดินทางด้วย',name:'children_under_six',type:'number',min:0,placeholder:'จำนวนเด็ก (ถ้าไม่มีให้เว้นว่าง)'}),
        !taxi&&jsx.jsx(Field,{label:'รูปแบบการเดินทาง',name:'trip_type',type:'select',choices:['เที่ยวเดียว','ไป-กลับ']}),
        !taxi&&jsx.jsx(Field,{label:'วันที่เดินทางกลับ (ถ้ามี)',name:'return_date',type:'date'}),
        (index===0||index===1||international)&&jsx.jsx(Field,{label:'ที่นั่งที่ต้องการ (ถ้ามี)',name:'seat',placeholder:'เช่น ริมหน้าต่าง'}),
        tour&&jsx.jsx(Field,{label:'จำนวนวันที่เดินทาง',name:'duration',type:'number',min:1,placeholder:'จำนวนวัน'}),
        tour&&jsx.jsx(Field,{label:'สถานที่ท่องเที่ยวหรือแผนเดินทาง',name:'itinerary',type:'textarea',wide:true,placeholder:'ระบุแผนเดินทางโดยย่อ'}),
        taxi&&jsx.jsx(Field,{label:'เที่ยวบินหรือจุดสังเกต (ถ้ามี)',name:'pickup_details',placeholder:'ระบุรายละเอียดจุดรับ'}),
        international&&jsx.jsx(Field,{label:'ด่านหรือจุดผ่านแดน (ถ้ามี)',name:'border_crossing',placeholder:'ระบุจุดผ่านแดน'})
      ]})]}),
      jsx.jsxs('section',{className:'booking-section',children:[jsx.jsx('h2',{children:t('ข้อมูลผู้ติดต่อ')}),jsx.jsxs('div',{className:'booking-grid',children:[
        jsx.jsx(Field,{label:'ชื่อผู้ติดต่อ',name:'contact_name',placeholder:'ชื่อและนามสกุล',required:true}),
        jsx.jsx(Field,{label:'เบอร์โทรศัพท์',name:'phone',type:'tel',placeholder:'เบอร์ที่ติดต่อได้',required:true}),
        jsx.jsx(Field,{label:'อีเมล (ถ้ามี)',name:'email',type:'email',placeholder:'example@email.com'}),
        jsx.jsx(Field,{label:'สัมภาระหรือความต้องการเพิ่มเติม',name:'notes',type:'textarea',wide:true,placeholder:'ระบุรายละเอียดเพิ่มเติม (ถ้ามี)'})
      ]})]}),
      jsx.jsx('div',{className:'booking-notice',role:'status',children:t(status||'บันทึกเป็นคำขอจองเพื่อรอดำเนินการ ยังไม่ใช่การยืนยันที่นั่งและยังไม่เชื่อมระบบออกตั๋วหรือบัญชี')}),
      jsx.jsx('button',{type:'submit',disabled:busy||!restaurantId,className:'booking-reset',style:{background:'#174a34',color:'white',marginRight:8},children:t(busy?'กำลังบันทึก…':'บันทึกคำขอจอง')}),
      jsx.jsx('button',{type:'reset',className:'booking-reset',children:t('ล้างข้อมูล')})
    ]}),
    jsx.jsxs('section',{className:'booking-form booking-section',children:[jsx.jsx('h2',{children:t('คำขอจองล่าสุด')}),loadError?jsx.jsx('p',{role:'alert',children:t('โหลดรายการจองไม่สำเร็จ กรุณารีเฟรชหน้า')}):bookings.length?jsx.jsx('div',{style:{display:'grid',gap:10},children:bookings.map(b=>jsx.jsxs('div',{style:{border:'1px solid #e2d6bd',borderRadius:8,padding:12},children:[jsx.jsxs('strong',{children:[t(b.booking_type===options[0]?'รถโดยสารภายในประเทศ':b.booking_type),b.details.bus_type?' · '+t(b.details.bus_type):'']}),jsx.jsxs('div',{children:[b.details.origin,' → ',b.details.destination,' · ',b.details.departure_date,' ',b.details.departure_time]}),(b.details.origin_station||b.details.destination_station)&&jsx.jsxs('div',{children:[t('สถานีขึ้นรถ'),': ',b.details.origin_station||'—',' · ',t('สถานีลงรถ'),': ',b.details.destination_station||'—']}),b.details.children_under_six!==undefined&&b.details.children_under_six!==''&&jsx.jsxs('div',{children:[t('จำนวนเด็กอายุไม่เกิน 5 ปีที่เดินทางด้วย'),': ',b.details.children_under_six]}),jsx.jsxs('div',{children:[b.details.contact_name,' · ',b.details.phone,' · ',t('รอดำเนินการ')]})]},b.id))}):jsx.jsx('p',{children:t('ยังไม่มีคำขอจอง')})]})
  ]})});
}
