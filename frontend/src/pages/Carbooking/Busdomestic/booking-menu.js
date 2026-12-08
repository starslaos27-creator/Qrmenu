import { r as React, j as jsx } from '../vendor-react-DCUvmuBu.js';
import { BookingForm } from './booking-form.js?v=20261204-add-locations';
import { useBookingTranslation } from './i18n/translations.js?v=20261203-location-fix';
import { VehicleForm } from './vehicle-form.js?v=20261204-station-sync';
import { e as api } from '../index-BjXGGWCT.js?v=20261120-currency-v1';

const options = ['จองที่นั่งรถเมล์โดยสาร', 'จองรถตู้โดยสาร', 'จองรถทัวร์ท่องเที่ยว', 'จองรถแท็กซี่', 'จองรถระหว่างประเทศ'];
const icons = ['🚌', '🚐', '🚍', '🚕', '🚍'];

export function BookingMenu({restaurantId}) {
  const t = useBookingTranslation();
  const [selected, setSelected] = React.useState(options[0]);
  const [open, setOpen] = React.useState(false);
  const [busType, setBusType] = React.useState('รถนั่ง');
  const [showVehicleNotice, setShowVehicleNotice] = React.useState(false);
  const [showVehicleTable, setShowVehicleTable] = React.useState(false);
  const [vehicles, setVehicles] = React.useState([]);
  const [vehicleError, setVehicleError] = React.useState(false);
  const [locations, setLocations] = React.useState({countries: [], stations: []});
  const [locationsError, setLocationsError] = React.useState(false);
  const locationAdded = (kind, item) => {
    setLocations(current => ({...current, [kind]: [...(current[kind] || []).filter(existing => existing.id !== item.id), item]}));
  };
  const refreshLocations = React.useCallback(async () => {
    if (!restaurantId) return;
    try { const data = await api(`/api/restaurants/${restaurantId}/car-bookings/locations`); setLocations(data); setLocationsError(false); }
    catch { setLocationsError(true); }
  }, [restaurantId]);
  const addLocation = async (name, place) => {
    const country = place && (locations.countries || []).find(item => item.name === place);
    if (place && !country) throw new Error('missing country');
    const data = await api(`/api/restaurants/${restaurantId}/car-bookings/${place ? 'stations' : 'countries'}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(place ? {name, country_id: country.id} : {name})
    });
    const item = place ? data.station : data.country;
    setLocations(current => ({...current, [place ? 'stations' : 'countries']: [...(current[place ? 'stations' : 'countries'] || []), item]}));
    return item.name;
  };
  React.useEffect(() => { setLocations({countries: [], stations: []}); refreshLocations(); }, [refreshLocations]);
  const refreshVehicles = React.useCallback(async () => {
    if (!restaurantId) return;
    try {
      const data = await api(`/api/restaurants/${restaurantId}/car-bookings/vehicles`);
      setVehicles(data.vehicles || []);
      setVehicleError(false);
    } catch { setVehicleError(true); }
  }, [restaurantId]);
  React.useEffect(() => { setVehicles([]); refreshVehicles(); }, [refreshVehicles]);
  return jsx.jsxs('section', { 'data-language-ui': true, style: { padding: '24px 16px', color: '#174a34' }, children: [
    jsx.jsxs('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, children: [
      jsx.jsxs('button', { type: 'button', 'aria-expanded': open, onClick: () => setOpen(!open), style: { display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 18px', border: '1px solid #174a34', borderRadius: 8, background: '#fff', color: '#174a34', cursor: 'pointer', fontWeight: 600 }, children: [t('จองรถ'), jsx.jsx('span', { 'aria-hidden': true, style: { display: 'inline-block', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }, children: '▾' })] }),
      jsx.jsxs('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }, children: [
        jsx.jsx('button', { type: 'button', 'aria-pressed': showVehicleTable, onClick: () => { setShowVehicleTable(value => !value); setOpen(false); refreshVehicles(); }, style: { display: 'inline-flex', alignItems: 'center', padding: '10px 18px', border: '1px solid #174a34', borderRadius: 8, background: showVehicleTable ? '#174a34' : '#fff', color: showVehicleTable ? '#fff' : '#174a34', cursor: 'pointer', fontWeight: 600 }, children: t('ข้อมูลรถที่กำลังใช้งาน') }),
        jsx.jsx('button', { type: 'button', onClick: () => setShowVehicleNotice(value => !value), 'aria-expanded': showVehicleNotice, style: { padding: '10px 18px', border: '1px solid #174a34', borderRadius: 8, background: '#174a34', color: '#fff', cursor: 'pointer', fontWeight: 600 }, children: `+ ${t('เพิ่มข้อมูลรถ')}` })
      ] })
    ] }),
    showVehicleNotice && jsx.jsx(VehicleForm, { restaurantId, t, vehicles, vehicleError, onSaved: type => { setBusType(type); setSelected(options[0]); return refreshVehicles(); }, onLocationAdded: locationAdded, onClose: () => { setShowVehicleNotice(false); refreshLocations(); } }),
    open && jsx.jsxs('fieldset', { 'aria-label': t('ประเภทการจอง'), style: { marginTop: 12, padding: 16, border: '1px solid #e2d6bd', borderRadius: 8, background: '#fff', width: 'fit-content' }, children: [jsx.jsx('style', { children: '.car-booking-option:hover,.car-booking-option:focus-within{background:#f4e4bd}' }), ...options.map((option, index) => jsx.jsxs('label', { className: 'car-booking-option', style: { display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 6, cursor: 'pointer' }, children: [jsx.jsx('input', { type: 'radio', name: 'booking-type', checked: selected === option, onChange: () => { setSelected(option); setShowVehicleTable(false); setOpen(false); }, style: { position: 'absolute', opacity: 0, width: 1, height: 1 } }), jsx.jsx('span', { 'aria-hidden': true, style: { fontSize: 20, lineHeight: 1 }, children: icons[index] }), t(index===0?'รถโดยสารภายในประเทศ':option)] }, option))] }),
    !showVehicleTable && selected === options[0] && jsx.jsx('div', { role: 'group', 'aria-label': t('ประเภทรถ'), style: { display: 'flex', gap: 8, marginTop: 16 }, children: ['รถนั่ง', 'รถนอน'].map(type => jsx.jsx('button', { type: 'button', 'aria-pressed': busType === type, onClick: () => setBusType(type), style: { padding: '9px 18px', border: '1px solid #174a34', borderRadius: 8, background: busType === type ? '#174a34' : '#fff', color: busType === type ? '#fff' : '#174a34', cursor: 'pointer', fontWeight: 600 }, children: t(type) }, type)) }),
    showVehicleTable && jsx.jsxs('section', { style: { marginTop: 20, padding: 20, border: '1px solid #dfcfb2', borderRadius: 16, background: '#fffaf1' }, children: [
      jsx.jsx('h2', { children: t('ข้อมูลรถที่กำลังใช้งาน') }),
      vehicleError ? jsx.jsx('p', { role: 'alert', children: t('โหลดข้อมูลรถไม่สำเร็จ') }) : vehicles.length ? jsx.jsx('div', { style: { overflowX: 'auto' }, children: jsx.jsxs('table', { style: { borderCollapse: 'collapse', minWidth: 1500, width: '100%', background: '#fff' }, children: [
        jsx.jsx('thead', { children: jsx.jsx('tr', { children: ['ชื่อบริษัท','เลขทะเบียนรถ','ประเภทรถ','จำนวนที่นั่ง','ต้นทาง','ปลายทาง','สถานีขึ้นรถ','สถานีลงรถ','วันที่เดินทาง','เวลาเดินทางที่ต้องการ','จำนวนผู้โดยสาร','จำนวนเด็กอายุไม่เกิน 5 ปีที่เดินทางด้วย','รูปแบบการเดินทาง','วันที่เดินทางกลับ (ถ้ามี)','ที่นั่งที่ต้องการ (ถ้ามี)','รูปภาพรถโดยสาร'].map(label => jsx.jsx('th', { scope: 'col', style: { border: '1px solid #d9cfbd', padding: 8, textAlign: 'left', background: '#e9f3ea', whiteSpace: 'nowrap' }, children: t(label) }, label)) }) }),
        jsx.jsx('tbody', { children: vehicles.map(v => {
          const d = v.trip_details || {};
          const values = [v.company_name,v.registration,t(v.vehicle_type),v.seat_count,d.origin,d.destination,d.origin_station,d.destination_station,d.departure_date,d.departure_time,d.passengers,d.children_under_six,d.trip_type ? t(d.trip_type) : '',d.return_date,d.seat];
          return jsx.jsxs('tr', { children: [
            ...values.map((value, index) => jsx.jsx('td', { style: { border: '1px solid #d9cfbd', padding: 8 }, children: value === undefined || value === null || value === '' ? '—' : value }, index)),
            jsx.jsx('td', { style: { border: '1px solid #d9cfbd', padding: 8 }, children: jsx.jsxs('div', { style: { display: 'flex', gap: 6 }, children: [v.exterior_image && jsx.jsx('img', { src: v.exterior_image, alt: t('รูปภาพภายนอกรถ'), style: { maxWidth: 100, maxHeight: 75, objectFit: 'contain' } }), v.interior_image && jsx.jsx('img', { src: v.interior_image, alt: t('รูปภาพภายในรถ'), style: { maxWidth: 100, maxHeight: 75, objectFit: 'contain' } })] }) })
          ] }, v.id);
        }) })
      ] }) }) : jsx.jsx('p', { children: t('ยังไม่มีข้อมูลรถ') })
    ] }),
    !showVehicleTable && jsx.jsx(BookingForm, { selected, options, icons, restaurantId, busType, t, locations, locationsError, addLocation })
  ] });
}
