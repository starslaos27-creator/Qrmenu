import { r as React, j as jsx } from '../vendor-react-DCUvmuBu.js';
import { BookingForm } from './booking-form.js?v=20261203-choices';
import { useBookingTranslation } from './i18n/translations.js?v=20261203-location-fix';
import { VehicleForm } from './vehicle-form.js?v=20261203-location-fix';

const options = ['จองที่นั่งรถเมล์โดยสาร', 'จองรถตู้โดยสาร', 'จองรถทัวร์ท่องเที่ยว', 'จองรถแท็กซี่', 'จองรถระหว่างประเทศ'];
const icons = ['🚌', '🚐', '🚍', '🚕', '🚍'];

export function BookingMenu({restaurantId}) {
  const t = useBookingTranslation();
  const [selected, setSelected] = React.useState(options[0]);
  const [open, setOpen] = React.useState(false);
  const [busType, setBusType] = React.useState('รถนั่ง');
  const [showVehicleNotice, setShowVehicleNotice] = React.useState(false);
  return jsx.jsxs('section', { 'data-language-ui': true, style: { padding: '24px 16px', color: '#174a34' }, children: [
    jsx.jsxs('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, children: [
      jsx.jsxs('button', { type: 'button', 'aria-expanded': open, onClick: () => setOpen(!open), style: { display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 18px', border: '1px solid #174a34', borderRadius: 8, background: '#fff', color: '#174a34', cursor: 'pointer', fontWeight: 600 }, children: [t('จองรถ'), jsx.jsx('span', { 'aria-hidden': true, style: { display: 'inline-block', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }, children: '▾' })] }),
      jsx.jsx('button', { type: 'button', onClick: () => setShowVehicleNotice(value => !value), 'aria-expanded': showVehicleNotice, style: { padding: '10px 18px', border: '1px solid #174a34', borderRadius: 8, background: '#174a34', color: '#fff', cursor: 'pointer', fontWeight: 600 }, children: `+ ${t('เพิ่มข้อมูลรถ')}` })
    ] }),
    showVehicleNotice && jsx.jsx(VehicleForm, { restaurantId, t, onClose: () => setShowVehicleNotice(false) }),
    open && jsx.jsxs('fieldset', { 'aria-label': t('ประเภทการจอง'), style: { marginTop: 12, padding: 16, border: '1px solid #e2d6bd', borderRadius: 8, background: '#fff', width: 'fit-content' }, children: [jsx.jsx('style', { children: '.car-booking-option:hover,.car-booking-option:focus-within{background:#f4e4bd}' }), ...options.map((option, index) => jsx.jsxs('label', { className: 'car-booking-option', style: { display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 6, cursor: 'pointer' }, children: [jsx.jsx('input', { type: 'radio', name: 'booking-type', checked: selected === option, onChange: () => { setSelected(option); setOpen(false); }, style: { position: 'absolute', opacity: 0, width: 1, height: 1 } }), jsx.jsx('span', { 'aria-hidden': true, style: { fontSize: 20, lineHeight: 1 }, children: icons[index] }), t(index===0?'รถโดยสารภายในประเทศ':option)] }, option))] }),
    selected === options[0] && jsx.jsx('div', { role: 'group', 'aria-label': t('ประเภทรถ'), style: { display: 'flex', gap: 8, marginTop: 16 }, children: ['รถนั่ง', 'รถนอน'].map(type => jsx.jsx('button', { type: 'button', 'aria-pressed': busType === type, onClick: () => setBusType(type), style: { padding: '9px 18px', border: '1px solid #174a34', borderRadius: 8, background: busType === type ? '#174a34' : '#fff', color: busType === type ? '#fff' : '#174a34', cursor: 'pointer', fontWeight: 600 }, children: t(type) }, type)) }),
    jsx.jsx(BookingForm, { selected, options, icons, restaurantId, busType, t })
  ] });
}
