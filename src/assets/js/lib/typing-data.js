// Text for the typing test: passages, word lists and the Lok Sewa exam rules.
//
// Every Nepali word here can be typed with the ordinary keys of both the Preeti layout and
// the Nepali Unicode Traditional layout (tests/typing.test.mjs checks each one). That is why
// the passages use no commas or question marks, and avoid the few letters that need an Alt
// code in Preeti (ङ, रू, द्व, ट्ट and similar).

/** Nepali passages for tests: each is longer than 225 words, the longest text an exam uses. */
export const PASSAGES_NE = [
  {
    id: 'nepal',
    title: 'नेपाल',
    text: `नेपाल दक्षिण एसियामा रहेको एउटा सुन्दर देश हो। यो देश उत्तरमा चीन र दक्षिणमा भारतको बीचमा छ। नेपालमा हिमाल पहाड र तराई गरी तीन प्रकारका भूभाग छन्। उत्तरतिर अग्ला हिमाल छन् भने दक्षिणतिर समथर तराई फैलिएको छ। सगरमाथा संसारको सबैभन्दा अग्लो हिमाल हो र यो नेपालमा पर्छ। यहाँका नदी हिमालबाट बग्दै दक्षिणतिर जान्छन्। कोसी गण्डकी र कर्णाली नेपालका ठूला नदी हुन्। नेपालमा धेरै जातजाति र भाषाभाषीका मानिस मिलेर बस्छन्। सबैले आफ्नो संस्कृति र चाडपर्वलाई माया गर्छन्। दसैँ र तिहार नेपालीका ठूला चाड हुन्। यी चाडमा परिवारका सबै सदस्य भेला हुन्छन् र खुसी साटासाट गर्छन्। नेपालको राजधानी काठमाडौँ हो। यहाँ पुराना मन्दिर दरबार र कलाकृति धेरै छन्। हरेक वर्ष धेरै पर्यटक नेपाल घुम्न आउँछन्। यी पाहुना हिमाल हेर्न पदयात्रा गर्न र यहाँको संस्कृति बुझ्न चाहन्छन्। पर्यटनले देशको आम्दानी बढाउन ठूलो मद्दत गर्छ। गाउँघरमा खेतीपाती गर्ने मानिस धेरै छन्। धान मकै गहुँ र कोदो यहाँका मुख्य बाली हुन्। पहाडका गाउँमा बिहान सबेरै उठेर काममा जाने चलन छ। सहरमा भने मानिस कार्यालय र पसलमा काम गर्छन्। हाम्रो देशको प्रकृति जोगाउनु हामी सबैको कर्तव्य हो। वन जंगल र नदीनाला सफा राखे मात्र आउने पुस्ताले पनि यो सुन्दरता देख्न पाउनेछ। हामीले आफ्नो गाउँ र सहर सफा राख्ने बानी बसाल्नु पर्छ। सानो प्रयासले पनि ठूलो परिवर्तन ल्याउन सक्छ। आफ्नो देशलाई माया गर्नु भनेको यहाँको माटो पानी र मानिसको ख्याल राख्नु हो।`,
  },
  {
    id: 'reading',
    title: 'पढ्ने बानी',
    text: `पुस्तक मानिसको असल साथी हो। पुस्तक पढ्ने बानीले हामीलाई नयाँ कुरा सिकाउँछ र सोच्ने शक्ति बढाउँछ। सानै उमेरदेखि पढ्ने बानी बसाल्यो भने जीवनभर फाइदा हुन्छ। असल पुस्तकले हामीलाई सही र गलत के हो भनेर बुझ्न सिकाउँछ। विद्यालयमा पढाइने विषय मात्र होइन कथा कविता र जीवनी पनि पढ्नु राम्रो हुन्छ। कथा पढ्दा हामी अन्य मानिसको अनुभवबाट सिक्छौँ। जीवनी पढ्दा ठूला मानिसले कति मेहनत गरेका थिए भन्ने थाहा हुन्छ। दिनमा आधा घण्टा मात्र पढे पनि एक वर्षमा धेरै पुस्तक सकिन्छन्। पढ्ने समय मिलाउन गाह्रो लाग्छ भने सुत्नुअघि केही पाना पढ्ने बानी राम्रो हो। पढेको कुरा साथीलाई सुनाउँदा त्यो कुरा अझ राम्ररी याद रहन्छ। आजकल मोबाइल र कम्प्युटरमा पनि पुस्तक पढ्न पाइन्छ। तर लामो समय पर्दा हेर्दा आँखा थाक्छ भन्ने कुरा बिर्सनु हुँदैन। गाउँ र सहरमा पुस्तकालय खोल्दा धेरै मानिसले पढ्ने मौका पाउँछन्। पुस्तकालयमा बसेर शान्त मनले पढ्दा ध्यान पनि बढ्छ। अभिभावकले बालबालिकालाई खेलौनासँगै पुस्तक पनि किनिदिनु पर्छ। घरमा ठूला मानिसले पढेको देखेर साना नानीले पनि पढ्न सिक्छन्। पढाइले मानिसलाई आफ्नो खुट्टामा उभिन सिकाउँछ। धेरै पढ्ने मानिसले बोल्दा र लेख्दा शब्द छान्न जानेको हुन्छ। त्यसैले आजैदेखि आफूलाई मन पर्ने एउटा पुस्तक छानेर पढ्न सुरु गरौँ। पढेको ज्ञान कसैले खोसेर लैजान सक्दैन। पुस्तक किन्न नसक्ने बेला साथीसँग मागेर पनि पढ्न सकिन्छ। आफूले पढिसकेको पुस्तक अर्को मानिसलाई दिँदा ज्ञान बाँडिन्छ। एउटा पुस्तकले एक जना मानिसको जीवन बदल्न सक्छ भने धेरै पुस्तकले समाज नै बदल्न सक्छन्।`,
  },
  {
    id: 'health',
    title: 'स्वास्थ्य',
    text: `स्वास्थ्य नै मानिसको सबैभन्दा ठूलो धन हो। शरीर स्वस्थ भएन भने धन र पद भएर पनि जीवन सुखी हुँदैन। स्वस्थ रहन धेरै पैसा खर्च गर्नु पर्दैन। बिहान सबेरै उठ्ने र केही बेर हिँड्ने बानीले शरीरलाई फुर्तिलो बनाउँछ। सफा पानी पिउनु र ताजा खाना खानु स्वस्थ जीवनको पहिलो नियम हो। हरियो सागपात फलफूल दाल र गेडागुडी हरेक दिन खानु पर्छ। धेरै चिल्लो र धेरै गुलियो खानाले शरीरलाई हानि गर्छ। खाना खानुअघि र शौचालय गएपछि साबुन पानीले हात धुनु पर्छ। यो सानो बानीले धेरै रोगबाट जोगाउँछ। राति समयमै सुत्ने र पुगेसम्म निदाउने गर्दा मन र शरीर दुवैले आराम पाउँछन्। दिनभर काम गर्दा बेला बेलामा उठेर हिँड्नु राम्रो हुन्छ। लामो समय एकै ठाउँमा बस्दा ढाड र घाँटी दुख्न सक्छ। शरीर मात्र होइन मन पनि स्वस्थ हुनु पर्छ। मन खुसी राख्न परिवार र साथीसँग कुरा गर्नु पर्छ। आफूलाई मन पर्ने काम गर्दा तनाव कम हुन्छ। बिरामी भएको बेला आफैँ औषधि नखाई स्वास्थ्यकर्मीको सल्लाह लिनु पर्छ। समयमै जाँच गराउँदा ठूलो रोग लाग्नबाट बच्न सकिन्छ। धूमपान र मदिराले शरीरलाई बिस्तारै कमजोर बनाउँछन्। त्यसैले यस्ता बानीबाट टाढा रहनु नै राम्रो हो। स्वस्थ मानिसले मात्र आफ्नो परिवार र समाजको सेवा गर्न सक्छ। आजैदेखि आफ्नो शरीरको ख्याल राखौँ। घर वरिपरि सफा राख्दा लामखुट्टे र झिँगा कम हुन्छन्। खुला ठाउँमा फोहोर फाल्ने बानी छोड्नु पर्छ। बालबालिकालाई सानैदेखि सफा रहन सिकाए उनको बानी जीवनभर रहन्छ। स्वस्थ बानी एक दिनमा बन्दैन तर हरेक दिन अलि अलि गर्दा बलियो हुन्छ।`,
  },
  {
    id: 'time',
    title: 'समय',
    text: `समय सबैभन्दा मूल्यवान कुरा हो। गएको समय कहिल्यै फर्केर आउँदैन। धन हरायो भने फेरि कमाउन सकिन्छ तर समय हरायो भने पाइँदैन। त्यसैले समयलाई सही काममा लगाउन जान्नु पर्छ। सफल मानिसले आफ्नो हरेक दिनको काम पहिले नै मिलाएर राख्छन्। बिहान उठेपछि आज के के गर्ने भनेर सोच्ने बानी राम्रो हो। ठूलो काम देखेर डराउनु हुँदैन। त्यसलाई साना भागमा बाँडेर एक एक गरी सक्दै जानु पर्छ। आजको काम भोलि गरौँला भनेर छोड्ने बानीले मानिसलाई पछाडि पार्छ। भोलि भन्ने दिन कहिले आउँछ कसैलाई थाहा हुँदैन। विद्यार्थीले पढ्ने खेल्ने र आराम गर्ने समय छुट्याएर चल्नु पर्छ। पढ्ने बेलामा पढाइमै ध्यान दिए थोरै समयमा धेरै कुरा सिकिन्छ। काम गर्ने मानिसले पनि कार्यालयको समय र परिवारको समय मिलाउनु पर्छ। समयमा काम सकिएपछि मन हलुका हुन्छ र आराम पनि मीठो लाग्छ। ढिलो गर्ने बानीले अन्य मानिसको समय पनि खेर जान्छ। भेट्ने समय दिएपछि ठीक समयमा पुग्नु राम्रो संस्कार हो। समयको पालना गर्ने मानिसलाई सबैले विश्वास गर्छन्। घडीले हामीलाई हरेक पल समय बितेको याद दिलाउँछ। नदीको पानी जस्तै समय पनि बगिरहन्छ र कसैको लागि रोकिँदैन। आज राम्रो काम गरे भोलि राम्रो हुन्छ। समयको कदर गर्ने मानिस नै जीवनमा अगाडि बढ्छ। हरेक बेलुका आज के काम सकियो र के बाँकी रह्यो भनेर हेर्नु पर्छ। बाँकी काम भोलिको सूचीमा सबैभन्दा माथि राख्नु पर्छ। यसरी चल्दा कुनै काम पनि बिर्सिँदैन। समय मिलाउन जान्ने मानिसले पढाइ काम र परिवार सबैलाई पुग्ने समय दिन सक्छ।`,
  },
  {
    id: 'computer',
    title: 'कम्प्युटर र टाइप',
    text: `आजको समयमा कम्प्युटर चलाउन जान्नु धेरै जरुरी भएको छ। कार्यालय विद्यालय बैंक र अस्पताल सबैतिर कम्प्युटरमा काम हुन्छ। चिठी लेख्न हिसाब राख्न र सूचना पठाउन कम्प्युटरले सजिलो बनाएको छ। कम्प्युटरमा छिटो काम गर्न राम्रो टाइप गर्न जान्नु पर्छ। टाइप गर्दा किबोर्ड नहेरी औँला चलाउने बानी बसाल्नु सबैभन्दा राम्रो तरिका हो। सुरुमा गति कम भए पनि सही अक्षर थिच्नमा ध्यान दिनु पर्छ। गल्ती कम गर्ने बानी परेपछि गति आफैँ बढ्दै जान्छ। हरेक दिन केही समय अभ्यास गर्दा एक महिनामै धेरै सुधार देखिन्छ। बस्दा ढाड सीधा राख्नु र आँखा पर्दाको माथिल्लो भागतिर पार्नु पर्छ। हात किबोर्डको बीचको लहरमा राखेर हरेक औँलाले आफ्नै अक्षर थिच्नु पर्छ। नेपाली टाइप गर्न पुरानो चलनको प्रीति र नयाँ चलनको युनिकोड गरी दुई तरिका छन्। सरकारी कार्यालयमा अहिले युनिकोडको प्रयोग बढ्दै गएको छ। युनिकोडमा लेखेको नेपाली अक्षर मोबाइल र कम्प्युटर दुवैमा उस्तै देखिन्छ। लोक सेवाको परीक्षा दिने धेरै युवाले टाइपको अभ्यास गर्छन्। परीक्षामा दिइएको पाठ हेरेर तोकिएको समयभित्र सही टाइप गर्नु पर्छ। गलत टाइप भएको शब्दले अंक घटाउँछ। त्यसैले छिटो भन्दा पहिले सही टाइप गर्न सिक्नु पर्छ। अभ्यास गर्दै गएपछि जो कोहीले पनि राम्रो टाइप गर्न सक्छ। अभ्यास गर्दा सुरुमा सजिला शब्द र पछि लामा वाक्य टाइप गर्नु राम्रो हुन्छ। आफ्नो गति र गल्ती हरेक हप्ता लेखेर राख्दा कति सुधार भयो भन्ने थाहा हुन्छ। थाकेको बेला केही बेर आराम गरेर फेरि सुरु गर्नु पर्छ। धैर्य र नियमित अभ्यास नै राम्रो टाइपको उपाय हो।`,
  },
];

/** English passages for tests: each is longer than 225 words. */
export const PASSAGES_EN = [
  {
    id: 'reading',
    title: 'The habit of reading',
    text: `Reading is one of the simplest habits a person can build, and one of the most useful. A book costs little, needs no power, and can be opened anywhere. When you read every day, even for twenty minutes, you meet new words, new places and new ways of thinking. Over a year those minutes add up to many books. Good readers are usually good writers too, because they have seen how clear sentences are made. They learn where a comma belongs and how a short sentence can carry a strong idea. Reading also trains attention. A phone pulls the mind in ten directions, but a page asks you to stay with one thought until it is finished. That skill helps in every exam and in every job. You do not have to start with long or difficult books. Choose a story you enjoy, or a subject you are curious about, and read a few pages before you sleep. Keep a small notebook and write down one thing you learned. If a book is boring, put it down and pick another; reading should not feel like a punishment. Libraries, second-hand shops and free websites make it easy to find something good. Parents who read at home often raise children who read, because children copy what they see. The best time to begin was years ago. The second best time is today, with the next page.`,
  },
  {
    id: 'typing',
    title: 'Learning to type',
    text: `Typing quickly is a skill that saves time every single day. Students write assignments, office workers answer messages, and programmers spend hours at the keyboard. A person who types forty words a minute finishes the same page in half the time of someone who types twenty. The secret is not strong fingers but good habits. First, sit up straight and keep both feet on the floor. Rest your fingers on the home row: the left hand on A, S, D and F, the right hand on J, K, L and the semicolon. Each finger has its own keys, and it should return home after every stroke. Second, do not look at the keyboard. It feels slow at the beginning, but your hands learn the positions faster than you expect. Third, care about accuracy before speed. Every mistake costs time, because you must stop, go back and fix it. If you type slowly and correctly, speed arrives by itself within a few weeks. Practise for fifteen minutes a day instead of two hours once a week. Short, regular sessions build memory in the fingers. Use real sentences, not only single letters, so that you learn common words as whole movements. Measure your speed once a week and write it down. Seeing the number rise is a good reason to continue. Typing is like riding a bicycle: once learned, it stays with you for life.`,
  },
  {
    id: 'health',
    title: 'A healthy day',
    text: `Good health is built from small choices repeated every day. It begins in the morning. People who wake at the same hour, drink a glass of water and move their body for a few minutes feel more awake than those who reach for a phone. A walk is enough; you do not need a gym. Food matters just as much. A plate with vegetables, lentils, rice or bread, and some fruit gives steady energy, while too much sugar and fried food makes the body tired. Eat slowly, and stop before you are completely full. During work or study, stand up once an hour and stretch your back, neck and wrists. Long hours in one position cause pain that is hard to remove later. Look away from the screen now and then, and let your eyes rest on something far away. Wash your hands with soap before meals; this simple habit prevents many illnesses. In the evening, spend time with family or friends, because the mind needs care as well as the body. Talking about a problem often makes it smaller. Try to sleep at a regular time, in a dark and quiet room, for seven or eight hours. Sleep is when the body repairs itself. None of these steps costs money, and none is difficult. The hard part is doing them again tomorrow, and the day after that. Start with one change this week, and add another when the first has become a habit.`,
  },
  {
    id: 'time',
    title: 'Using time well',
    text: `Everyone receives the same twenty-four hours, yet some people seem to do far more with them. They are not faster or cleverer; they simply decide in advance how the day will be used. A short list written in the morning is a powerful tool. Put the most important task first, and begin it before you open any message. Large jobs look frightening, so break them into small pieces that each take less than an hour. Finishing one piece gives the energy to start the next. Learn to say no to things that do not matter, because every yes takes time from something else. Avoid the habit of delay. The work you leave for tomorrow does not become easier; it only becomes more urgent. If a task takes two minutes, do it now. Protect your attention as carefully as your money. Turn off notifications while you study, and keep the phone in another room. Rest is part of good planning, not the opposite of it. A tired mind makes mistakes, so take short breaks and sleep enough. Being on time is also a form of respect. When you arrive late, you spend other people's minutes as well as your own. At the end of the day, look at your list and notice what was done. Small progress, repeated daily, becomes a large result over a year. Plan tomorrow before you sleep, so that the morning begins with a clear first step.`,
  },
  {
    id: 'mountains',
    title: 'Mountains and rivers',
    text: `A mountain looks still, but it is always changing. Snow falls on the high peaks in winter and packs into ice. In spring and summer the ice melts, and thousands of small streams run down the slopes. They join one another, grow wider and become rivers that travel for hundreds of kilometres before they reach the sea. Along the way a river carries water for drinking, for crops and for power. Towns grow on its banks, and farmers depend on the soil it leaves behind after a flood. Forests on the hills hold that soil in place. When trees are cut carelessly, rain washes the earth away, and landslides block roads and bury fields. People who live in the mountains know this well. They build terraces, narrow steps cut into the hillside, so that water slows down and plants can grow. Life there is hard work: paths are steep, winters are cold, and the nearest market may be a day's walk away. Yet the air is clean, the views are wide, and neighbours help each other. Travellers come from far away to walk the trails and see the sunrise on the snow. Their visits bring income, but also rubbish and noise if nobody takes care. A mountain gives a great deal to the people below it. Keeping its forests, water and paths healthy is a way of saying thank you. Anyone who visits can help by carrying their own rubbish back down.`,
  },
];

/** Common Nepali words, used to build practice lessons for whichever keys have been learned. */
export const WORDS_NE = `काम नाम मन कम बन जन वन पान कान मान जान सान बास पास मास नाक साक मामा काका बाबा नाना काकी मामी सानी पानी जानी मानी बानी कमी कमाना सामान कपास जवान पवन सपना बिना मिन कि जिब सिप
नानी बाका पाका काज जब सब कब वास सास नासा कसम बस पनि मनमा कामना नमन पावन जीवन बिस नाका साना काका
तर घर भर हर सर थर धर कर मर डर जर गर गरी भरी हरी तरी सरी धरी घरी चरी परी
आमा बुबा दाजु भाइ दिदी बहिनी छोरा छोरी साथी गुरु चेला नाति हजुर आफू हामी तिमी उनी यो त्यो को के कुन कति किन कहाँ यहाँ त्यहाँ जहाँ कसरी
एक दुई तीन चार पाँच छ सात आठ नौ दस सय हजार लाख
आज भोलि हिजो अहिले पहिले पछि अघि सधैँ कहिले बिहान दिउँसो साँझ राति दिन रात हप्ता महिना वर्ष साल समय बेला घडी
घर गाउँ सहर देश बाटो खेत बारी वन पहाड हिमाल नदी खोला ताल पानी हावा आगो माटो ढुंगा रुख फूल फल पात घाँस बोट
खाना भात दाल तरकारी रोटी दूध दही घिउ चिया चिनी नुन तेल मासु माछा फलफूल आलु प्याज मकै धान गहुँ कोदो चामल
आँखा कान नाक मुख हात खुट्टा टाउको कपाल दाँत जिब्रो घाँटी पेट ढाड मुटु छाला औँला
रातो निलो हरियो पहेँलो कालो सेतो खैरो गुलाबी
राम्रो नराम्रो ठूलो सानो लामो छोटो अग्लो होचो मोटो दुब्लो नयाँ पुरानो तातो चिसो मीठो तीतो अमिलो पिरो सजिलो गाह्रो सफा फोहोर छिटो ढिलो धेरै थोरै सबै केही अलि
जानु आउनु खानु पिउनु सुत्नु उठ्नु बस्नु हिँड्नु दौडनु पढ्नु लेख्नु बोल्नु सुन्नु हेर्नु देख्नु गर्नु दिनु लिनु राख्नु भन्नु सोध्नु सिक्नु बुझ्नु खेल्नु हाँस्नु रुनु किन्नु बेच्नु पकाउनु धुनु
छ छैन हो होइन थियो हुन्छ गर्छ गर्छु गर्छन् जान्छ आउँछ खान्छ पढ्छ लेख्छ भन्छ सक्छ पर्छ चाहिन्छ
विद्यालय कक्षा किताब कापी कलम शिक्षक विद्यार्थी पाठ प्रश्न उत्तर परीक्षा अंक नतिजा पुस्तक अक्षर शब्द वाक्य भाषा नेपाली
काम पैसा पसल बजार बैंक कार्यालय सरकार कानुन नियम सेवा सूचना चिठी फोन मोबाइल कम्प्युटर गाडी बस साइकल बाटो पुल
मानिस बच्चा महिला पुरुष परिवार समाज जनता नेता किसान मजदुर डाक्टर नर्स प्रहरी सैनिक
माया खुसी दुःख डर रिस आशा विश्वास सत्य झुटो धर्म कर्म शान्ति मेहनत सफलता जीवन संसार प्रकृति स्वास्थ्य शिक्षा ज्ञान
र तर वा अनि पनि मात्र नै त भने कि किनभने त्यसैले सँग बाट लाई को का की मा देखि सम्म तिर भित्र बाहिर माथि तल अगाडि पछाडि नजिक टाढा
कौशल पौडी चौर नौलो गौरव मौका ऋण ऋषि विद्या श्रम श्री रुचि विश्राम परिश्रम श्रेणी
ऐन ऐना ऊन ईश्वर ओखर औषधि एकता इनार उमेर अचार आकाश ओठ
१ २ ३ ४ ५ ६ ७ ८ ९ १० १२ २५ ५० ७५ १०० ३६५ २०८३ १५० २००
छ। हो। थियो। हुन्छ। गर्छ।`.split(/\s+/);

/** Common English words for practice lessons. */
export const WORDS_EN = `a as ad add all ask dad fad fall flask glad had half hall has lad lass sad salad shall slag gas gash hash jag lash dash flash
he she her his the them then they this that there these those here where when what who why how
is it in if of on or to do go so no up us we me my be by at an am and are but for not you can did get got had has him its let may new now old one our out own put say see set she too two use way
all any ask big boy buy day end far few fly four good great hand have help high home just keep kind know land last late left life like line list live long look made make many mean more most move much must name near need next note only open over page part place play read real right road room same school seem side small some soon such take tell than time tree turn very want week well went were will with word work year your
able about above after again air also always animal answer around away back because been before began begin being below better between both bring build came carry change children city close come could country course cut different does done down draw each early earth eat enough even every example eye face family father feel find first follow food form found friend from front gave give group grow hard head hear heard house idea important inside into keep kept large later learn leave letter light little might money morning mother mountain never night number often once other paper people person picture plant point power problem question quick quiet reach ready river run said saw second sentence short should show simple since sing sit sleep slow sound speak spell stand start still stop story study sun sure table teacher their thing think thought three through today together took toward under until usually walk watch water while white whole without world would write young
zero zone size lazy quiz exam extra next text box fix six mix wax fox jazz buzz quick quite queen equal square
Asia Africa Nepal India China Japan Kathmandu Pokhara London Sunday Monday Tuesday Wednesday Thursday Friday Saturday January February March April May June July August September October November December
Sita Ram Hari Gita Maya Dev Anil Kiran He She They We You It The This That What When Where Who Why How Yes No Dear Sir Madam Good Thank Please Hello
A: Q: Dr. Mr. Ms. "Yes" "No" "Hello" Hi? Who? Why? ZIP XL CV BMI NB <b> <i> M.A. B.Sc. V.I.P.
1 2 3 4 5 6 7 8 9 10 12 24 30 45 60 75 100 365 1990 2026 50-50 10-12 1=1 2-3 9-5 a=b 3-4 7=7 x-y
[1] [2] [a] [b] [ok] a\\b c\\d [x] [yes] [no]
~ ! @ # $ % ^ & * ( ) _ + $5 $20 50% 100% #1 #7 a+b 2+2 (a) (b) (ok) me@you yes! no! go! A&B 5*4 x^2 a_b file_1 ~home`.split(/\s+/);

/**
 * Lok Sewa Aayog (Public Service Commission) typing tests, exactly as written in the syllabus
 * of each post. `slabs` is the marks table: [from this many correct words a minute, marks].
 * Correct words a minute = (total words typed - wrong words) / minutes.
 */
const STEP = (from, step, first, add, top) => {
  const rows = [[0, 0]];
  for (let marks = first, at = from; marks <= top + 1e-9; marks += add, at += step) rows.push([at, Math.round(marks * 100) / 100]);
  return rows;
};
export const PSC_EXAMS = [
  {
    id: 'computer-operator',
    post: 'Computer Operator / Data Entry Supervisor',
    postNe: 'कम्प्युटर अपरेटर / डाटा इन्ट्री सुपरभाइजर',
    service: 'Nepal Miscellaneous Service, non-gazetted first class',
    source: 'https://psc.gov.np/site_uploads/course/2024020706362365c324e776b76.pdf',
    inForce: 'in force from 22 Magh 2080 (5 February 2024)',
    minutes: 5,
    ne: { words: 200, marks: 5, slabs: STEP(3.5, 3.5, 0.5, 0.5, 5) },
    en: { words: 225, marks: 5, slabs: STEP(4, 4, 0.5, 0.5, 5) },
  },
  {
    id: 'nayab-subba',
    post: 'Nayab Subba',
    postNe: 'नायब सुब्बा',
    service: 'Non-technical services, non-gazetted first class',
    source: 'https://psc.gov.np/site_uploads/course/2024072511021066a230b2d30f6.pdf',
    inForce: 'approved on 20 Asar 2081 (4 July 2024), for advertisements from fiscal year 2081/82',
    minutes: 5,
    ne: { words: 150, marks: 2.5, slabs: STEP(5, 2.5, 0.5, 0.25, 2.5) },
    en: { words: 200, marks: 2.5, slabs: STEP(6, 3, 0.5, 0.25, 2.5) },
  },
  {
    id: 'kharidar',
    post: 'Kharidar',
    postNe: 'खरिदार',
    service: 'Non-technical services, non-gazetted second class',
    source: 'https://psc.gov.np/site_uploads/course/2024072511005966a2306b5a7ca.pdf',
    inForce: 'approved on 20 Asar 2081 (4 July 2024), for advertisements from fiscal year 2081/82',
    minutes: 5,
    ne: { words: 150, marks: 2.5, slabs: STEP(5, 2.5, 0.5, 0.25, 2.5) },
    en: { words: 200, marks: 2.5, slabs: STEP(6, 3, 0.5, 0.25, 2.5) },
  },
];
