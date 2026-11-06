-- 공통코드 화면에 추가·수정·삭제 기능이 생겨 저장·엑셀 버튼을 켠다
update sys_menu
   set save_yn = 'Y',
       excel_yn = 'Y',
       updated_at = now(),
       updated_by = 'system'
 where menu_code = 'SYS_CODE';
