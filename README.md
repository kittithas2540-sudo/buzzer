# 🎊 Quiz Buzzer – Happy New Year 2027

เกมชิงสิทธิ์ตอบคำถามด้วย QR Code สำหรับพิธีกร 1 คนและผู้เล่นสูงสุด **50 คนต่อห้อง** ใช้ Firebase Realtime Database และ Anonymous Authentication

## วิธีเปิดใช้งาน (สำคัญ)

1. เปิด Firebase Console ของโปรเจกต์ **buzzer-d75da** > **Realtime Database > Rules**
2. **แทนที่ Rules ชุดเดิมทั้งหมด** ด้วยเนื้อหาในไฟล์ [database.rules.json](database.rules.json) แล้วกด **Publish** — อย่าใช้ Rules ชุดก่อนหน้า เพราะสิทธิ์เขียนที่ระดับห้องอาจเปิดช่องให้เลี่ยงกฎย่อย
3. ตรวจสอบว่า Authentication > Sign-in method > **Anonymous** ขึ้น Enabled
4. ไปที่ GitHub Repository > **Settings > Pages** > **Build and deployment** > เลือก **Deploy from a branch** > Branch `main` / `(root)` แล้วกด **Save**
5. เปิดเว็บไซต์: https://kittithas2540-sudo.github.io/buzzer/
6. เลือก **สำหรับพิธีกร** > สร้างห้อง > ให้ผู้เล่นสแกน QR Code หรือกรอกรหัส 6 หลัก

## กติกา

- พิธีกรอ่านคำถามและกด **เปิดให้กด**
- ระบบใช้ Firebase Realtime Database transaction ตัดสินผู้ที่ส่งการเขียนสำเร็จก่อน (ไม่รับประกันผู้สัมผัสหน้าจอก่อนจริง เพราะความหน่วงอินเทอร์เน็ตแต่ละคนต่างกัน)
- **ตอบถูก** = +10 คะแนน ปิดรับการกด
- **ตอบผิด** = บล็อกคนเดิมชั่วคราว เปิดให้คนอื่นกดชิงสิทธิ์ใหม่
- **คำถามถัดไป** = ล้างผู้ชนะและการบล็อก เปิดรอบใหม่
- มีโหมดฉายจอ ปรับคะแนน และดาวน์โหลด CSV

## ข้อควรรู้

- ต้องมีอินเทอร์เน็ตทั้งเครื่องพิธีกรและโทรศัพท์ผู้เล่น
- สิทธิ์พิธีกรผูกกับ Firebase Anonymous Auth ของเบราว์เซอร์เดิม **อย่าล้างข้อมูลเว็บไซต์หรือเปลี่ยนเบราว์เซอร์ระหว่างจัดงาน**
- ชื่อผู้เล่นและคะแนนในห้องสามารถอ่านได้โดยคนที่รู้รหัสห้อง ไม่ควรกรอกข้อมูลอ่อนไหว
- ยังไม่ใช่ระบบแข่งขันระดับมืออาชีพที่ชดเชย latency หรือป้องกันการปั่นห้องทุกกรณี
- Firebase Web configuration เป็นรหัสประจำแอปสาธารณะ ไม่ใช่ secret; ห้ามเพิ่ม service account/private key ลง GitHub
- ฟอนต์ Google และไลบรารี QR Code โหลดผ่าน CDN
- หาก QR Code โหลดไม่ได้ สามารถใช้ลิงก์เข้าร่วมที่แสดงใต้ภาพได้

## โครงสร้างไฟล์

- `index.html` หน้าเลือกบทบาท
- `host.html`, `host.js` หน้าพิธีกรและระบบคะแนน
- `player.html`, `player.js` หน้าผู้เล่นและปุ่มชิงสิทธิ์
- `styles.css` ธีม Happy New Year 2027
- `shared.js`, `firebase-config.js` ระบบเชื่อมต่อ Firebase
- `database.rules.json` **คัดลอกไปวางใน Firebase Console ด้วยตนเอง** (GitHub Pages ไม่ได้เผยแพร่ Rules ไป Firebase โดยอัตโนมัติ)
