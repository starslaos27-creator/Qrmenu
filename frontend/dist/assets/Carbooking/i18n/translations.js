import { r as React } from '../../vendor-react-DCUvmuBu.js';

// Thai text is the stable key; saved booking values remain unchanged across languages.
const rows = [
 ['พิมพ์ชื่อเพื่อเพิ่ม','Type a name to add','ພິມຊື່ເພື່ອເພີ່ມ','输入名称以添加','Nhập tên để thêm','추가할 이름 입력'],
 ['กรุณาเข้าสู่ระบบอีกครั้ง','Please sign in again','ກະລຸນາເຂົ້າລະບົບອີກຄັ້ງ','请重新登录','Vui lòng đăng nhập lại','다시 로그인하세요'],
 ['ไม่มีสิทธิ์เพิ่มข้อมูล','You do not have permission to add items','ທ່ານບໍ່ມີສິດເພີ່ມຂໍ້ມູນ','您没有添加权限','Bạn không có quyền thêm','추가 권한이 없습니다'],
 ['มีรายการนี้อยู่แล้ว กรุณาเลือกจากรายการ','This item already exists. Select it from the list.','ມີລາຍການນີ້ແລ້ວ ກະລຸນາເລືອກຈາກລາຍການ','该项已存在，请从列表中选择。','Mục này đã tồn tại. Vui lòng chọn từ danh sách.','이미 있는 항목입니다. 목록에서 선택하세요.'],
 ['เพิ่มข้อมูลไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อ','Could not add the item. Check your connection.','ເພີ່ມຂໍ້ມູນບໍ່ສຳເລັດ ກະລຸນາກວດສອບການເຊື່ອມຕໍ່','添加失败，请检查网络连接。','Không thể thêm. Vui lòng kiểm tra kết nối.','추가하지 못했습니다. 연결을 확인하세요.'],
 ['เพิ่มตัวเลือก','Add option','ເພີ່ມຕົວເລືອກ','添加选项','Thêm lựa chọn','선택 항목 추가'],
 ['ชื่อรายการ','Name','ຊື່ລາຍການ','名称','Tên','이름'],
 ['เพิ่ม','Add','ເພີ່ມ','添加','Thêm','추가'],
 ['ยกเลิก','Cancel','ຍົກເລີກ','取消','Hủy','취소'],
 ['เลือกต้นทางหรือปลายทางก่อน','Select an origin or destination first','ເລືອກຕົ້ນທາງ ຫຼື ປາຍທາງກ່ອນ','请先选择出发地或目的地','Chọn điểm đi hoặc điểm đến trước','먼저 출발지 또는 목적지를 선택하세요'],
 ['ข้อมูลรถโดยสาร','Passenger vehicle information','ຂໍ້ມູນລົດໂດຍສານ','客运车辆信息','Thông tin xe khách','여객 차량 정보'],
 ['ข้อมูลทั่วไป','General information','ຂໍ້ມູນທົ່ວໄປ','基本信息','Thông tin chung','일반 정보'],
 ['ชื่อบริษัท','Company name','ຊື່ບໍລິສັດ','公司名称','Tên công ty','회사명'],
 ['เลขทะเบียนรถ','Vehicle registration','ເລກທະບຽນລົດ','车牌号码','Biển số xe','차량 번호'],
 ['จำนวนที่นั่ง','Number of seats','ຈຳນວນບ່ອນນັ່ງ','座位数量','Số chỗ ngồi','좌석 수'],
 ['เส้นทางเดินรถ','Route','ເສັ້ນທາງເດີນລົດ','行驶路线','Tuyến đường','운행 경로'],
 ['รูปภาพรถโดยสาร','Vehicle photos','ຮູບພາບລົດໂດຍສານ','车辆照片','Ảnh xe khách','차량 사진'],
 ['รูปภาพภายนอกรถ','Exterior photo','ຮູບພາບພາຍນອກລົດ','车辆外部照片','Ảnh bên ngoài xe','차량 외부 사진'],
 ['รูปภาพภายในรถ','Interior photo','ຮູບພາບພາຍໃນລົດ','车辆内部照片','Ảnh bên trong xe','차량 내부 사진'],
 ['JPG, PNG หรือ WebP ไม่เกิน 1 MB','JPG, PNG or WebP up to 1 MB','JPG, PNG ຫຼື WebP ບໍ່ເກີນ 1 MB','JPG、PNG 或 WebP，不超过 1 MB','JPG, PNG hoặc WebP tối đa 1 MB','JPG, PNG 또는 WebP, 최대 1 MB'],
 ['กรุณาเลือกรูป JPG, PNG หรือ WebP ขนาดไม่เกิน 1 MB ต่อรูป','Choose a JPG, PNG or WebP image up to 1 MB each','ກະລຸນາເລືອກຮູບ JPG, PNG ຫຼື WebP ບໍ່ເກີນ 1 MB ຕໍ່ຮູບ','请选择每张不超过 1 MB 的 JPG、PNG 或 WebP 图片','Chọn ảnh JPG, PNG hoặc WebP tối đa 1 MB mỗi ảnh','각 이미지가 1 MB 이하인 JPG, PNG 또는 WebP를 선택하세요'],
 ['อ่านรูปไม่สำเร็จ กรุณาลองใหม่','Could not read the image. Please try again.','ອ່ານຮູບບໍ່ສຳເລັດ ກະລຸນາລອງໃໝ່','无法读取图片，请重试。','Không đọc được ảnh. Vui lòng thử lại.','이미지를 읽지 못했습니다. 다시 시도하세요.'],
 ['บันทึกข้อมูลรถแล้ว','Vehicle saved','ບັນທຶກຂໍ້ມູນລົດແລ້ວ','车辆信息已保存','Đã lưu thông tin xe','차량 정보가 저장되었습니다'],
 ['บันทึกข้อมูลรถไม่สำเร็จ กรุณาลองใหม่','Could not save the vehicle. Please try again.','ບັນທຶກຂໍ້ມູນລົດບໍ່ສຳເລັດ ກະລຸນາລອງໃໝ່','保存失败，请重试。','Không lưu được xe. Vui lòng thử lại.','차량 정보를 저장하지 못했습니다. 다시 시도하세요.'],
 ['บันทึกข้อมูลรถ','Save vehicle','ບັນທຶກຂໍ້ມູນລົດ','保存车辆信息','Lưu thông tin xe','차량 정보 저장'],
 ['ข้อมูลรถที่บันทึก','Saved vehicles','ຂໍ້ມູນລົດທີ່ບັນທຶກ','已保存车辆','Xe đã lưu','저장된 차량'],
 ['โหลดข้อมูลรถไม่สำเร็จ','Could not load vehicles','ໂຫຼດຂໍ້ມູນລົດບໍ່ສຳເລັດ','无法加载车辆信息','Không tải được xe','차량 정보를 불러오지 못했습니다'],
 ['ยังไม่มีข้อมูลรถ','No vehicles yet','ຍັງບໍ່ມີຂໍ້ມູນລົດ','暂无车辆信息','Chưa có thông tin xe','등록된 차량이 없습니다'],
 ['ที่นั่ง','seats','ບ່ອນນັ່ງ','座','chỗ','석'],
 ['ปิด','Close','ປິດ','关闭','Đóng','닫기'],
 ['เพิ่มข้อมูลรถ','Add vehicle','ເພີ່ມຂໍ້ມູນລົດ','添加车辆','Thêm xe','차량 추가'],
 ['แบบฟอร์มเพิ่มข้อมูลรถยังไม่พร้อมใช้งาน','The vehicle form is not available yet.','ແບບຟອມເພີ່ມຂໍ້ມູນລົດຍັງບໍ່ພ້ອມໃຊ້ງານ','车辆信息表单暂未开放。','Biểu mẫu thêm xe chưa sẵn sàng.','차량 정보 양식은 아직 사용할 수 없습니다.'],
 ['ระบุเอง','Enter manually','ລະບຸເອງ','手动输入','Tự nhập','직접 입력'],
 ['รถโดยสารภายในประเทศ','Domestic passenger bus','ລົດໂດຍສານພາຍໃນປະເທດ','国内客运巴士','Xe khách nội địa','국내 여객버스'],
 ['จัดการประเทศและสถานี','Manage countries and stations','ຈັດການປະເທດ ແລະ ສະຖານີ','管理国家和车站','Quản lý quốc gia và bến xe','국가 및 정류장 관리'],
 ['เพิ่มประเทศ','Add country','ເພີ່ມປະເທດ','添加国家','Thêm quốc gia','국가 추가'],
 ['ชื่อประเทศ','Country name','ຊື່ປະເທດ','国家名称','Tên quốc gia','국가 이름'],
 ['ประเทศ','Country','ປະເທດ','国家','Quốc gia','국가'],
 ['เลือกประเทศ','Select country','ເລືອກປະເທດ','选择国家','Chọn quốc gia','국가 선택'],
 ['เลือกประเทศก่อน','Select a country first','ເລືອກປະເທດກ່ອນ','请先选择国家','Chọn quốc gia trước','먼저 국가를 선택하세요'],
 ['เพิ่มสถานี','Add station','ເພີ່ມສະຖານີ','添加车站','Thêm bến xe','정류장 추가'],
 ['ชื่อสถานี','Station name','ຊື່ສະຖານີ','车站名称','Tên bến xe','정류장 이름'],
 ['เลือกสถานี','Select station','ເລືອກສະຖານີ','选择车站','Chọn bến xe','정류장 선택'],
 ['เพิ่มประเทศก่อน แล้วจึงเพิ่มสถานีภายใต้ประเทศนั้น','Add a country first, then add stations for it.','ເພີ່ມປະເທດກ່ອນ ແລ້ວຈຶ່ງເພີ່ມສະຖານີໃນປະເທດນັ້ນ','请先添加国家，再添加该国的车站。','Thêm quốc gia trước, sau đó thêm bến xe.','국가를 먼저 추가한 후 해당 국가의 정류장을 추가하세요.'],
 ['โหลดข้อมูลประเทศและสถานีไม่สำเร็จ','Could not load countries and stations','ໂຫຼດຂໍ້ມູນປະເທດ ແລະ ສະຖານີບໍ່ສຳເລັດ','无法加载国家和车站','Không tải được quốc gia và bến xe','국가 및 정류장을 불러오지 못했습니다'],
 ['เพิ่มข้อมูลไม่สำเร็จ โปรดตรวจสอบชื่อซ้ำและลองอีกครั้ง','Could not add. Check for duplicate names and try again.','ເພີ່ມຂໍ້ມູນບໍ່ສຳເລັດ ກວດສອບຊື່ຊ້ຳ ແລະ ລອງອີກຄັ້ງ','添加失败，请检查名称是否重复后重试。','Không thể thêm. Kiểm tra tên trùng và thử lại.','추가하지 못했습니다. 중복 이름을 확인하고 다시 시도하세요.'],
 ['สถานีขึ้นรถ','Boarding station','ສະຖານີຂຶ້ນລົດ','上车站','Bến lên xe','탑승 정류장'],
 ['สถานีลงรถ','Drop-off station','ສະຖານີລົງລົດ','下车站','Bến xuống xe','하차 정류장'],
 ['ระบุสถานีขึ้นรถ','Enter boarding station','ລະບຸສະຖານີຂຶ້ນລົດ','填写上车站','Nhập bến lên xe','탑승 정류장 입력'],
 ['ระบุสถานีลงรถ','Enter drop-off station','ລະບຸສະຖານີລົງລົດ','填写下车站','Nhập bến xuống xe','하차 정류장 입력'],
 ['จำนวนเด็กอายุไม่เกิน 5 ปีที่เดินทางด้วย','Number of accompanying children aged 5 or under','ຈຳນວນເດັກອາຍຸບໍ່ເກີນ 5 ປີທີ່ເດີນທາງນຳ','同行的5岁及以下儿童人数','Số trẻ em từ 5 tuổi trở xuống đi cùng','동반하는 만 5세 이하 어린이 수'],
 ['จำนวนเด็ก (ถ้าไม่มีให้เว้นว่าง)','Number of children (leave blank if none)','ຈຳນວນເດັກ (ຖ້າບໍ່ມີໃຫ້ປ່ອຍຫວ່າງ)','儿童人数（没有请留空）','Số trẻ em (để trống nếu không có)','어린이 수 (없으면 비워두세요)'],
 ['จองรถ','Book transport','ຈອງລົດ','车辆预订','Đặt xe','차량 예약'],
 ['ประเภทรถ','Vehicle type','ປະເພດລົດ','车辆类型','Loại xe','차량 유형'],
 ['ประเภทการจอง','Booking type','ປະເພດການຈອງ','预订类型','Loại đặt xe','예약 유형'],
 ['รถนั่ง','Seated bus','ລົດນັ່ງ','座位巴士','Xe ghế ngồi','좌석 버스'],
 ['รถนอน','Sleeper bus','ລົດນອນ','卧铺巴士','Xe giường nằm','침대 버스'],
 ['จองที่นั่งรถเมล์โดยสาร','Book a bus seat','ຈອງບ່ອນນັ່ງລົດເມ','预订巴士座位','Đặt chỗ xe buýt','버스 좌석 예약'],
 ['จองรถตู้โดยสาร','Book a passenger van','ຈອງລົດຕູ້','预订客运面包车','Đặt xe khách','승합차 예약'],
 ['จองรถทัวร์ท่องเที่ยว','Book a tour bus','ຈອງລົດທົວທ່ອງທ່ຽວ','预订旅游巴士','Đặt xe du lịch','관광버스 예약'],
 ['จองรถแท็กซี่','Book a taxi','ຈອງລົດແທັກຊີ','预订出租车','Đặt taxi','택시 예약'],
 ['จองรถระหว่างประเทศ','Book international transport','ຈອງລົດລະຫວ່າງປະເທດ','预订国际交通','Đặt xe quốc tế','국제 차량 예약'],
 ['กรอกรายละเอียดการเดินทางและข้อมูลผู้ติดต่อ','Enter trip and contact details','ປ້ອນຂໍ້ມູນການເດີນທາງ ແລະ ຜູ້ຕິດຕໍ່','填写行程和联系人信息','Nhập thông tin chuyến đi và liên hệ','여행 및 연락처 정보 입력'],
 ['ข้อมูลการเดินทาง','Trip details','ຂໍ້ມູນການເດີນທາງ','行程信息','Thông tin chuyến đi','여행 정보'],
 ['ประเทศต้นทาง','Departure country','ປະເທດຕົ້ນທາງ','出发国家','Nước khởi hành','출발 국가'],['ประเทศปลายทาง','Destination country','ປະເທດປາຍທາງ','目的地国家','Nước đến','도착 국가'],
 ['จุดรับ','Pickup point','ຈຸດຮັບ','上车地点','Điểm đón','탑승 장소'],['จุดส่ง','Drop-off point','ຈຸດສົ່ງ','下车地点','Điểm trả','하차 장소'],['ต้นทาง','Origin','ຕົ້ນທາງ','出发地','Điểm đi','출발지'],['ปลายทาง','Destination','ປາຍທາງ','目的地','Điểm đến','목적지'],
 ['วันที่เดินทาง','Travel date','ວັນເດີນທາງ','出行日期','Ngày đi','여행 날짜'],['เวลารับ','Pickup time','ເວລາຮັບ','接送时间','Giờ đón','탑승 시간'],['เวลาเดินทางที่ต้องการ','Preferred departure time','ເວລາເດີນທາງທີ່ຕ້ອງການ','期望出发时间','Giờ khởi hành mong muốn','희망 출발 시간'],
 ['จำนวนผู้โดยสาร','Number of passengers','ຈຳນວນຜູ້ໂດຍສານ','乘客人数','Số hành khách','승객 수'],['รูปแบบการเดินทาง','Trip type','ຮູບແບບການເດີນທາງ','行程类型','Loại hành trình','여행 유형'],['เลือก','Select','ເລືອກ','请选择','Chọn','선택'],['เที่ยวเดียว','One way','ຂາດຽວ','单程','Một chiều','편도'],['ไป-กลับ','Round trip','ໄປ-ກັບ','往返','Khứ hồi','왕복'],
 ['วันที่เดินทางกลับ (ถ้ามี)','Return date (if applicable)','ວັນກັບ (ຖ້າມີ)','返回日期（如有）','Ngày về (nếu có)','귀국 날짜 (해당 시)'],['ที่นั่งที่ต้องการ (ถ้ามี)','Seat preference (optional)','ບ່ອນນັ່ງທີ່ຕ້ອງການ (ຖ້າມີ)','座位偏好（选填）','Chỗ ngồi mong muốn (nếu có)','좌석 선호 (선택)'],['จำนวนวันที่เดินทาง','Number of days','ຈຳນວນວັນເດີນທາງ','出行天数','Số ngày đi','여행 일수'],['สถานที่ท่องเที่ยวหรือแผนเดินทาง','Destinations or itinerary','ສະຖານທີ່ທ່ອງທ່ຽວ ຫຼື ແຜນເດີນທາງ','景点或行程','Điểm tham quan hoặc lịch trình','관광지 또는 일정'],
 ['เที่ยวบินหรือจุดสังเกต (ถ้ามี)','Flight or landmark (optional)','ຖ້ຽວບິນ ຫຼື ຈຸດສັງເກດ (ຖ້າມີ)','航班或地标（选填）','Chuyến bay hoặc địa điểm nhận biết','항공편 또는 랜드마크'],['ด่านหรือจุดผ่านแดน (ถ้ามี)','Border crossing (optional)','ດ່ານຊາຍແດນ (ຖ້າມີ)','过境口岸（选填）','Cửa khẩu (nếu có)','국경 통과 지점'],
 ['ข้อมูลผู้ติดต่อ','Contact details','ຂໍ້ມູນຜູ້ຕິດຕໍ່','联系人信息','Thông tin liên hệ','연락처 정보'],['ชื่อผู้ติดต่อ','Contact name','ຊື່ຜູ້ຕິດຕໍ່','联系人姓名','Tên liên hệ','담당자 이름'],['เบอร์โทรศัพท์','Phone number','ເບີໂທລະສັບ','电话号码','Số điện thoại','전화번호'],['อีเมล (ถ้ามี)','Email (optional)','ອີເມວ (ຖ້າມີ)','电子邮箱（选填）','Email (nếu có)','이메일 (선택)'],['สัมภาระหรือความต้องการเพิ่มเติม','Luggage or additional requests','ສຳພາລະ ຫຼື ຄວາມຕ້ອງການເພີ່ມເຕີມ','行李或其他需求','Hành lý hoặc yêu cầu khác','수하물 또는 추가 요청'],
 ['คำขอจองล่าสุด','Recent booking requests','ຄຳຂໍຈອງລ່າສຸດ','最近的预订请求','Yêu cầu đặt xe gần đây','최근 예약 요청'],['ยังไม่มีคำขอจอง','No booking requests yet','ຍັງບໍ່ມີຄຳຂໍຈອງ','暂无预订请求','Chưa có yêu cầu đặt xe','예약 요청이 없습니다'],['รอดำเนินการ','Pending','ລໍຖ້າດຳເນີນການ','待处理','Đang chờ xử lý','처리 대기'],['บันทึกคำขอจอง','Save booking request','ບັນທຶກຄຳຂໍຈອງ','保存预订请求','Lưu yêu cầu đặt xe','예약 요청 저장'],['กำลังบันทึก…','Saving…','ກຳລັງບັນທຶກ…','正在保存…','Đang lưu…','저장 중…'],['ล้างข้อมูล','Clear form','ລ້າງຂໍ້ມູນ','清空表单','Xóa thông tin','양식 지우기'],
 ['กรุณาระบุวันเดินทางกลับให้ตรงกับแผนการเดินทาง','Please enter a valid return date','ກະລຸນາໃສ່ວັນກັບໃຫ້ຖືກຕ້ອງ','请填写有效的返回日期','Vui lòng nhập ngày về hợp lệ','올바른 귀국 날짜를 입력하세요'],['บันทึกคำขอจองแล้ว รอการดำเนินการ','Booking request saved and pending','ບັນທຶກຄຳຂໍຈອງແລ້ວ ລໍຖ້າດຳເນີນການ','预订请求已保存，待处理','Đã lưu yêu cầu, đang chờ xử lý','예약 요청이 저장되었습니다'],['บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง','Could not save. Please try again','ບັນທຶກບໍ່ສຳເລັດ ກະລຸນາລອງອີກຄັ້ງ','保存失败，请重试','Không thể lưu. Vui lòng thử lại','저장하지 못했습니다. 다시 시도하세요'],['โหลดรายการจองไม่สำเร็จ กรุณารีเฟรชหน้า','Could not load bookings. Refresh the page','ໂຫຼດລາຍການບໍ່ສຳເລັດ ກະລຸນາໂຫຼດໜ້າຄືນ','加载失败，请刷新页面','Không tải được danh sách, hãy tải lại trang','목록을 불러오지 못했습니다. 새로고침하세요'],
 ['บันทึกเป็นคำขอจองเพื่อรอดำเนินการ ยังไม่ใช่การยืนยันที่นั่งและยังไม่เชื่อมระบบออกตั๋วหรือบัญชี','This saves a pending request, not a seat confirmation. Ticketing and accounting are not connected.','ບັນທຶກເປັນຄຳຂໍລໍຖ້າດຳເນີນການ ຍັງບໍ່ຢືນຢັນບ່ອນນັ່ງ ແລະ ຍັງບໍ່ເຊື່ອມອອກປີ້ ຫຼື ບັນຊີ','保存为待处理请求，不代表座位确认；尚未连接出票或账务系统。','Lưu yêu cầu chờ xử lý, chưa xác nhận chỗ và chưa kết nối vé hoặc kế toán.','대기 요청으로 저장되며 좌석 확정이 아닙니다. 발권 및 회계는 연결되지 않았습니다.'],
 ['เช่น ลาว','e.g. Laos','ເຊັ່ນ ລາວ','例如：老挝','Ví dụ: Lào','예: 라오스'],['เช่น ไทย','e.g. Thailand','ເຊັ່ນ ໄທ','例如：泰国','Ví dụ: Thái Lan','예: 태국'],['ระบุสถานที่หรือสถานีต้นทาง','Enter departure location or station','ລະບຸສະຖານທີ່ ຫຼື ສະຖານີຕົ້ນທາງ','填写出发地点或车站','Nhập địa điểm hoặc bến đi','출발 장소 또는 역 입력'],['ระบุสถานที่หรือสถานีปลายทาง','Enter destination or station','ລະບຸສະຖານທີ່ ຫຼື ສະຖານີປາຍທາງ','填写目的地或车站','Nhập địa điểm hoặc bến đến','도착 장소 또는 역 입력'],['จำนวนคน','Number of people','ຈຳນວນຄົນ','人数','Số người','인원'],['เช่น ริมหน้าต่าง','e.g. window','ເຊັ່ນ ຕິດປ່ອງຢ້ຽມ','例如：靠窗','Ví dụ: cạnh cửa sổ','예: 창가'],['จำนวนวัน','Number of days','ຈຳນວນວັນ','天数','Số ngày','일수'],['ระบุแผนเดินทางโดยย่อ','Briefly describe the itinerary','ລະບຸແຜນເດີນທາງໂດຍຫຍໍ້','简述行程','Mô tả ngắn lịch trình','일정을 간략히 입력'],['ระบุรายละเอียดจุดรับ','Enter pickup details','ລະບຸລາຍລະອຽດຈຸດຮັບ','填写上车详情','Nhập chi tiết điểm đón','탑승 장소 입력'],['ระบุจุดผ่านแดน','Enter border crossing','ລະບຸດ່ານຊາຍແດນ','填写过境口岸','Nhập cửa khẩu','국경 통과 지점 입력'],['ชื่อและนามสกุล','Full name','ຊື່ ແລະ ນາມສະກຸນ','姓名','Họ và tên','성명'],['เบอร์ที่ติดต่อได้','Contact phone number','ເບີທີ່ຕິດຕໍ່ໄດ້','联系电话','Số điện thoại liên hệ','연락 가능한 번호'],['ระบุรายละเอียดเพิ่มเติม (ถ้ามี)','Additional details (optional)','ລະບຸລາຍລະອຽດເພີ່ມເຕີມ (ຖ້າມີ)','其他信息（选填）','Thông tin bổ sung (nếu có)','추가 정보 (선택)']
];
const columns = {en:1,lo:2,zh:3,vi:4,ko:5};
const dictionary = new Map(rows.map(row => [row[0], row]));
const readLocale = () => { try { return localStorage.getItem('qrmenu.locale') || localStorage.getItem('shopqr-language') || 'th'; } catch { return 'th'; } };
export function useBookingTranslation() {
  const [locale,setLocale] = React.useState(readLocale);
  React.useEffect(() => {
    const message = e => { if (e.origin === location.origin && e.data?.type === 'shopqr:set-locale') setLocale(e.data.locale); };
    const storage = e => { if (e.key === 'qrmenu.locale' || e.key === 'shopqr-language') setLocale(readLocale()); };
    window.addEventListener('message',message); window.addEventListener('storage',storage);
    return () => { window.removeEventListener('message',message); window.removeEventListener('storage',storage); };
  }, []);
  return value => dictionary.get(value)?.[columns[locale]] || value;
}
