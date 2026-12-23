# แฟ้มผลงาน

Dashboard สรุปกิจกรรม เปิดดูที่ https://tanakrit-js.github.io/portfolio/

- ข้อมูลทั้งหมดอยู่ใน `data/activities.json` ตัวเลขและกราฟคำนวณจากไฟล์นี้
- เพิ่มกิจกรรม: เพิ่มรายการใน `activities` (วันที่เป็น `YYYY-MM-DD`, ไม่ทราบชั่วโมงใส่ `null`) แล้วแก้ `exported`
- `"public": false` ซ่อนรายการจากหน้าเว็บเท่านั้น คนอื่นยังอ่านได้จากไฟล์ใน repo ถ้าเป็นข้อมูลที่ไม่ควรเปิดเผย ให้ลบออกจากไฟล์
- ดูในเครื่อง: `python3 -m http.server` แล้วเปิด http://localhost:8000
- ฟอนต์ Anuphan ใช้สัญญาอนุญาต OFL (`fonts/OFL.txt`)
