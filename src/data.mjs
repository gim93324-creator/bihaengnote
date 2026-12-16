const ybm="https://exam.toeic.co.kr/receipt/examSchList.php";
const examRaw=[
["586","12-27","27-01-06","26-11-09","26-12-14","26-12-16","26-12-23"],
["587","01-16","01-26","26-11-30","01-04","01-06","01-13"],["588","01-31","02-09","26-12-14","01-18","01-20","01-28"],
["589","02-14","02-25","26-12-28","02-01","02-03","02-11"],["590","02-21","03-02","01-04","02-08","02-10","02-18"],["591","02-28","03-09","01-11","02-15","02-17","02-25"],
["592","03-14","03-23","01-25","03-01","03-03","03-11"],["593","03-28","04-06","02-08","03-15","03-17","03-25"],
["594","04-11","04-20","02-22","03-29","03-31","04-08"],["595","04-25","05-04","03-08","04-12","04-14","04-22"],
["596","05-09","05-18","03-22","04-26","04-28","05-06"],["597","05-30","06-08","04-12","05-17","05-19","05-27"],
["598","06-12","06-22","04-26","05-31","06-02","06-09"],["599","06-27","07-06","05-10","06-14","06-16","06-24"],
["600","07-11","07-20","05-24","06-28","06-30","07-08"],["601","07-25","08-03","06-07","07-12","07-14","07-22"],
["602","08-08","08-17","06-21","07-26","07-28","08-05"],["603","08-22","09-02","07-05","08-09","08-11","08-19"],["604","08-29","09-07","07-12","08-16","08-18","08-26"],
["605","09-12","09-21","07-26","08-30","09-01","09-09"],["606","09-26","10-05","08-09","09-13","09-15","09-23"],
["607","10-17","10-26","08-30","10-04","10-06","10-14"],["608","10-31","11-09","09-13","10-18","10-20","10-28"],
["609","11-14","11-23","09-27","11-01","11-03","11-11"],["610","11-28","12-07","10-11","11-15","11-17","11-25"],
["611","12-12","12-21","10-25","11-29","12-01","12-09"],["612","12-25","28-01-04","11-08","12-13","12-15","12-22"]];
const stamp=(m,y)=> m.length===8?"20"+m:y+"-"+m;
const exams=examRaw.map(([id,...a])=>[id,...a.map(p=>stamp(p,id==="586"?"2026":"2027"))]);
const prompts=[
"화난 승객이 안전벨트를 풀고 일어나려고 합니다. 어떤 순서로 대응하나요?",
"불만이 많은 고객과 대화해 문제를 해결한 경험을 말해 보세요.",
"Tell me about a time you worked with someone under pressure.",
"Why do you want to work as cabin crew? Give one specific example.",
"탑승권에 적힌 좌석을 잘못 본 승객에게 어떻게 안내하겠어요?",
"Tell me about a time you noticed a safety risk and spoke up."];
const jobs=[
 {id:"jeju",name:"제주항공",mark:"7C",region:"국내",title:"2026년 하반기 신입 객실승무원",kind:"지난 공고",deadline:"2026-08-13T17:00:00+09:00",url:"https://www.jejuair.net/ko/about/newsDetail.do?billboardNo=0000000800",archive:"https://www.saramin.co.kr/zf_user/jobs/view?rec_idx=54668480",language:{toeic:600,ts:"IM1",opic:"IM1",from:"2024-08-06",domestic:true},criteria:[["eligible","공고의 근무지·입사 조건 확인"]],extra:"학력 제한 없음. 일본어·중국어 회화 우대. 국민체력100 인증서 1~3등급은 해당 공고의 2차 면접 단계 요건이었으며 최초 지원 필수는 아니었습니다.",route:"서류 → 1차 면접 → 2차 면접 → 채용검진·최종 발표",tip:"체력 인증은 공고에 기재된 제출 단계와 발급 인정일을 함께 확인하세요."}
];
const topics=[
[1,"사진 묘사","사람이 무엇을 하는지, 물건은 어디 있는지 따로 봐요.","be + 동사-ing는 진행 중인 행동, under는 아래, beside는 옆이에요.","지문 없이 사진을 보고 동작과 위치를 영어로 하나씩 말해보세요."],
[2,"질문과 응답","첫 질문 단어를 듣고 답의 종류를 먼저 예상해요.","When → 시간, Who → 사람, Where → 장소. Could you…?는 부탁일 수 있어요.","문제를 들은 뒤 보기 전에 가능한 대답을 스스로 한 번 말해보세요."],
[3,"짧은 대화","대화 전 질문을 훑어 상황과 다음 행동을 예측해요.","변경 전·후 숫자가 모두 들리면 latest/new/instead 뒤 정보를 확인해요.","한 번 듣고 누가 무엇을 원하는지 한 문장으로 써보세요."],
[4,"안내 방송","목적, 변경사항, 해야 할 행동을 듣는 연습이에요.","was scheduled for는 원래 일정, will begin at은 실제 시작 시각.","시간을 두 개 들으면 각각 ‘이전’과 ‘새 일정’으로 나눠 메모하세요."],
[5,"문장 빈칸","뜻을 번역하기 전에 빈칸에 필요한 말의 역할부터 봐요.","will 뒤는 동사원형. 동작을 꾸밀 때는 politely 같은 부사를 써요.","오답 문장마다 ‘자리’와 ‘뜻’을 각각 한 줄로 설명해보세요."],
[6,"문맥 빈칸","앞뒤 두 문장에서 상황과 말하는 목적을 찾는 파트예요.","Thank you for your understanding은 공지에서 양해를 구하는 표현이에요.","빈칸을 가린 채 읽고 들어갈 뜻을 먼저 한국어로 써보세요."],
[7,"실용 독해","질문을 먼저 읽고, 날짜·장소·조건을 표시해요.","this week only 같은 예외나 if절에 답이 숨어 있을 수 있어요.","정답 고른 뒤 지문 안에서 근거 표현 한 개를 고르세요."]
];
const q3="Traveler: My ticket says Gate 8, but the screen shows a different gate. Staff: Your new gate is 12, on the upper level. Take the stairs beside the café. Traveler: Thank you. I’ll go there now.";
const q4="Good morning. Today’s workshop was scheduled for nine, but it will begin at nine thirty. Please bring a photo ID when you check in at the front desk.";
const staff="Dear staff, The cafeteria will be closed on Friday for maintenance. During this time, lunch will be available in Room 202.";
const club="English Conversation Club meets Tuesdays at 6 p.m. in Room 304. This week only, we will meet in Room 217. New members should bring a notebook.";
const Q = [
[1,"장면과 가장 잘 맞는 문장은?",["A worker is posting a schedule.","A passenger is opening a suitcase.","Some chairs are being removed.","A window is being cleaned."],0,"post는 문서나 공지를 게시하다는 뜻이에요. is posting은 지금 하는 행동이에요.","scene1"],
[1,"장면과 가장 잘 맞는 문장은?",["Two boxes are on the table.","A table is being moved.","Two boxes are under a table.","The boxes have been opened."],2,"under는 아래, on은 위예요. 상자의 위치를 확인하세요.","scene2"],
[2,"가장 알맞은 응답을 고르세요.",["At six fifteen.","At the north entrance.","About ten passengers."],0,"When은 시간 질문이에요. At 뒤에 시각이 오는지 들어보세요.",null,"When does the shuttle leave?"],
[2,"가장 알맞은 응답을 고르세요.",["The printer is new.","Sure, I can do that now.","They arrived yesterday."],1,"Could you …?는 정중한 부탁. 바로 해주겠다는 답이 자연스러워요.",null,"Could you print two copies of this form?"],
[2,"가장 알맞은 응답을 고르세요.",["It starts at two.","In the meeting room.","Ms. Lee from training."],2,"Who에는 사람으로 답해요. 시간·장소 응답과 구별하세요.",null,"Who is leading the safety briefing?"],
[3,"What problem does the traveler mention?",["A missing passport","A changed gate","A delayed train","A damaged bag"],1,"new gate is 12라는 말에서 탑승구 변경을 알 수 있어요.",null,q3],
[3,"What will the traveler probably do next?",["Go upstairs","Buy a ticket","Talk to the driver","Pick up a suitcase"],0,"Take the stairs beside the café라고 안내받았으므로 위층으로 가요.",null,q3],
[4,"What time will the workshop begin?",["9:00","9:15","9:30","10:00"],2,"원래 9시였지만 begin at nine thirty라고 변경됐어요.",null,q4],
[4,"What should guests bring?",["A printed ticket","A photo ID","A notebook","A water bottle"],1,"Please bring a photo ID가 직접 근거예요.",null,q4],
[5,"The front desk will _____ at eight tomorrow.",["open","opens","opened","opening"],0,"조동사 will 뒤에는 동사 기본형 open을 써요."],
[5,"Please check the timetable _____ you leave for the airport.",["during","before","despite","between"],1,"before 뒤에 주어 you와 동사 leave가 와서 ‘떠나기 전에’라는 뜻이에요."],
[5,"Mina answered the passenger's question _____.",["polite","politeness","politely","politer"],2,"answered를 꾸미는 말은 부사 politely(정중하게)예요."],
[5,"The training room is on the second floor, next _____ the elevators.",["for","at","to","with"],2,"next to는 ‘바로 옆에’라는 묶음 표현이에요."],
[6,"Dear staff, the cafeteria will be _____ on Friday for maintenance.",["closed","close","closingly","closure"],0,"will be closed는 ‘문을 닫을 예정’이라는 뜻이에요.","Lunch will be available in Room 202. Thank you for your understanding."],
[6,"Thank you for your _____.",["permission","understanding","location","arrival"],1,"Thank you for your understanding은 불편을 안내한 뒤 양해를 구할 때 써요.",staff],
[7,"What is different this week?",["The time","The fee","The meeting room","The club name"],2,"304호에서 217호로 바뀌었어요. 시간 변화는 없어요.",club],
[7,"What are new members asked to bring?",["A lunch box","A notebook","A dictionary","A name tag"],1,"bring a notebook이라는 말을 직접 찾을 수 있어요.",club],
[7,"What should employees do if they lack a measuring tape?",["Order a uniform online","Email their manager","Visit the service desk","Wait until Friday"],2,"if 절 조건을 확인한 뒤 visit the service desk를 찾으면 돼요.","Please send your uniform measurements by Thursday. If you do not have a measuring tape, visit the service desk before 5 p.m."]
].map(([part,prompt,choices,answer,why,text,audio],i)=>({id:"b"+(i+1),part,prompt,choices,answer,why,text,audio}));
const stages=[
 ["1–8주","기초 문장과 소리","품사·문장 뼈대 / Part 1·2. 매일 5문제와 1줄 오답."],
 ["9–16주","토익 문제 적응","Part 3·4 상황 듣기와 Part 5 문법. 놓친 단어는 예문째 저장."],
 ["17–24주","문맥과 문서 읽기","Part 6·7. 정답마다 근거가 있는 문장을 표시."],
 ["25–32주","시간 관리","시간을 재고 LC·RC를 나누어 풀이. 틀린 유형 위주로 재도전."],
 ["33–40주","모의 시험과 약점","실전 길이의 정식 모의고사는 적법한 교재를 사용. 점수 대신 유형별 실수 원인 비교."],
 ["41–48주","시험·재도전","성적을 기록하고 취약 파트를 압축. 실제 응시 성적으로 다음 목표를 수정."]
];
export const seed={version:"2026-12-11",ybm,exams,jobs,topics,prompts,questions:Q,stages};
