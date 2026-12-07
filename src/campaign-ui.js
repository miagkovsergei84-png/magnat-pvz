// Presentation-only components for the story campaign. Inputs are plain data;
// no game state is mutated and all dynamic text is escaped before insertion.
globalThis.PptCampaignUI = (() => {
  const words = {
    ru: {
      map: 'Карта путешествия', mapAltVillage: 'Открытая часть карты: деревня', mapAltTown: 'Открытая часть карты: деревня и городок',
      village: 'Деревня', town: 'Городок', city: 'Мегаполис', capital: 'Столица',
      completed: 'Пройдено', current: 'Текущая глава', locked: 'Закрыто',
      goals: 'Цели главы', goalDone: 'Выполнено', goalPending: 'В процессе',
      continue: 'Продолжить', advance: 'Отправиться в городок', finish: 'Завершить главу',
      cityOutskirts: 'Мегаполис · Окраина', cityCenter: 'Мегаполис · Центр', moveCenter: 'Переехать в центр',
      chooseTitle: 'Кто поедет с вами?', chooseHelp: 'Выберите одного сотрудника для следующей главы.',
      noStaff: 'Пока нет сотрудника для переезда. Пригласите помощника бесплатно, затем выберите его.', rescue: 'Пригласить помощника бесплатно', back: 'Назад', next: 'Далее'
    },
    en: {
      map: 'Journey map', mapAltVillage: 'Discovered map: the village', mapAltTown: 'Discovered map: the village and town',
      village: 'Village', town: 'Town', city: 'City', capital: 'Capital',
      completed: 'Completed', current: 'Current chapter', locked: 'Locked',
      goals: 'Chapter goals', goalDone: 'Completed', goalPending: 'In progress',
      continue: 'Continue', advance: 'Travel to town', finish: 'Complete chapter',
      cityOutskirts: 'City · Outskirts', cityCenter: 'City · Downtown', moveCenter: 'Move downtown',
      chooseTitle: 'Who will come with you?', chooseHelp: 'Choose one employee to join you in the next chapter.',
      noStaff: 'There is no employee available to join you yet. Invite a helper for free, then select them.', rescue: 'Invite a helper for free', back: 'Back', next: 'Next'
    }
  };
  const portraitPaths = Object.freeze({
    anna: 'assets/campaign/anna-portrait.webp',
    maya: 'assets/campaign/maya-portrait.webp',
    leo: 'assets/campaign/leo-portrait.webp',
    narrator: 'assets/campaign/narrator-portrait.webp',
    player: 'assets/characters-webp/uniform-female-a.webp',
    playerCasual: 'assets/campaign/hero-casual.webp',
    playerUniform: 'assets/campaign/hero-uniform.webp',
    eli: 'assets/campaign/eli-portrait.webp',
    nika: 'assets/campaign/nika-portrait-20261111.webp',
    cityBlogger: 'assets/campaign/city-blogger-portrait-20261111.webp'
  });
  function escape(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }
  function locale(lang) { return lang === 'ru' ? words.ru : words.en; }
  function chapterIndex(chapter) {
    return chapter === 4 || chapter === 'capital' ? 3 : chapter === 3 || chapter === 'city' ? 2 : chapter === 2 || chapter === 'town' || chapter === 'district' ? 1 : 0;
  }
  function action(name, label, kind = 'primary', value) {
    return '<button type="button" class="campaignButton campaignButton--' + kind + '" data-a="' + name + '"' +
      (value === undefined ? '' : ' data-v="' + escape(value) + '"') + '>' + escape(label) + '</button>';
  }
  function roleAdvice({lang='en',staff=[],up={}}={}) {
    const ru=lang==='ru',count=role=>staff.filter(person=>person.role===role).length;
    if(!staff.length)return {text:ru?'1. Найми помощника ниже. 2. В его карточке выбери роль. 3. На следующей смене он займётся этой работой.':'1. Hire a helper below. 2. Choose a role on their card. 3. They will do that job next shift.',role:null};
    if(staff.length===1&&count('load')&&!up.ai&&!up.locker)return {text:ru?'Грузчик разгружает поставки и помогает с полками, а заказы выдаёшь ты. Когда наймёшь второго сотрудника, попробуй назначить его кассиром.':'Your loader unloads deliveries and helps stock shelves; you serve customers. When you hire a second employee, try assigning them as cashier.',role:null};
    if(!count('cash')&&!up.ai&&!up.locker)return {text:ru?'Кассира нет: выдача заказов и приём возвратов остаются тебе. Чтобы поручить их сотруднику, выбери «Кассир» в его карточке.':'No cashier: you handle pickups and returns. Choose Cashier on an employee’s card to delegate them.',role:'cash'};
    if(!count('load')&&!up.robot)return {text:ru?'Грузчика нет: поставку нужно разгружать тебе. Выбери «Грузчик» у сотрудника, если не успеваешь забирать коробки из машины.':'No loader: you unload deliveries. Choose Loader on an employee’s card if you cannot empty the truck in time.',role:'load'};
    if(!count('cash'))return {text:ru?'Кассира нет. Автоматизация помогает с частью заказов; следи за очередью и обслуживай остальных гостей сам или назначь кассира.':'There is no cashier. Automation helps with some orders; watch the queue and serve the remaining customers yourself or assign a cashier.',role:'cash'};
    if(!count('sort')&&!up.robot)return {text:ru?'Отдельного сортировщика нет. Грузчик раскладывает коробки, когда свободен от разгрузки; ты тоже можешь помогать.':'No dedicated sorter. The loader shelves parcels between deliveries; you can help too.',role:null};
    return {text:ru?'Основные задачи распределены. При скоплении коробок помогай разгрузке и сортировке, при очереди — выдаче.':'The main jobs are covered. Help unload and shelve when parcels pile up, or serve customers when queues grow.',role:null};
  }
  function teamGuide({lang='en',staff=[],up={},guided=false}={}) {
    const ru=lang==='ru',advice=roleAdvice({lang,staff,up});
    const jobs=ru?[['Грузчик','Машина → пол. Без разгрузки помогает раскладывать коробки.'],['Сортировщик','Пол → полки. Не разгружает машину и не выдаёт заказы.'],['Кассир','Полки → гости. Выдаёт заказы и принимает возвраты; поставку не разгружает.']]:
      [['Loader','Truck → floor. Helps shelve parcels between deliveries.'],['Sorter','Floor → shelves. Does not unload trucks or serve customers.'],['Cashier','Shelves → customers. Handles pickups and returns; does not unload deliveries.']];
    const counts=['load','sort','cash'].map((role,i)=>jobs[i][0]+': '+staff.filter(person=>person.role===role).length).join(' · ');
    return '<section class="teamRoleGuide" aria-label="'+(ru?'Роли сотрудников':'Employee roles')+'"><b>'+(ru?'Кто за что отвечает':'Who does what')+'</b><p>'+escape(counts)+'</p>'+
      (!guided?'<p class="teamRoleAdvice">'+escape(advice.text)+'</p>':'')+
      (!guided&&advice.role?action('teamRoleFocus',ru?'Показать, где сменить роль':'Show where to change a role','secondary',advice.role):'')+
      '<details'+(staff.length<2?' open':'')+'><summary>'+(ru?'Как назначать роли':'How to assign roles')+'</summary><ol>'+jobs.map(job=>'<li><b>'+job[0]+'</b> — '+job[1]+'</li>').join('')+'</ol><p>'+
      (ru?'У каждого сотрудника одна роль. Перед наймом выбери должность в карточке кандидата, затем нажми «Нанять». Позже роль можно бесплатно изменить в карточке сотрудника; выбранная выделена. Зарплата списывается при найме и после каждой смены. Нанимать по одному на каждую роль необязательно: часть работы можешь делать сам.':'Each employee has one role. Choose a job on the candidate’s card, then tap Hire. You can change the job for free later on the employee’s card; the selected job is highlighted. Wages are charged at hiring and after each shift. You can cover some jobs yourself instead of hiring for every role.')+'</p></details></section>';
  }
  // Explain the real checks without inventing new targets or changing progress.
  function goalHints({lang='en',checks={},chapter,center=false,technologySeen=false,aiIntroduced=false,centerIntroSeen=false,aiLevel=0,playing=false,ready=false,finished=false}={}) {
    const ru=lang==='ru',h={},left=q=>Math.max(0,q.target-(q.current||0));
    for(const [key,q] of Object.entries(checks)){
      if(q.met)continue;
      const n=left(q);
      if(['shifts','centerShifts'].includes(key))h[key]=ru?'Заверши ещё смен: '+n+'.':'Finish '+n+' more shifts.';
      else if(key==='served')h[key]=ru?'Выдай ещё посылок: '+n+'. Помогай кассиру, если очередь растёт.':'Hand out '+n+' more parcels. Help the cashier when queues grow.';
      else if(key==='rating')h[key]=ru?'Держи рейтинг не ниже ★'+q.minimum+'. Осталось смен подряд: '+Math.max(0,q.target-q.streak)+'. Смена ниже порога сбрасывает серию. Не заставляй гостей ждать: проверь роль кассира и наличие коробок на полках.':'Keep rating at ★'+q.minimum+' or above for '+Math.max(0,q.target-q.streak)+' more consecutive shifts. A shift below the target resets the streak. Check cashier coverage and stocked shelves to shorten waits.';
      else if(key==='staff')h[key]=q.kind==='new_hire'?(ru?'Открой «Магазин → Команда» и найми нового сотрудника. Помощник из прошлой главы здесь не считается.':'Open Shop → Team and hire a new employee. The helper from the previous chapter does not count here.'):(ru?'Открой «Магазин → Команда», выбери должность и найми сотрудника.':'Open Shop → Team, choose a job and hire an employee.');
      else if(key==='cash')h[key]=q.kind==='town_revenue'?(ru?'Заработай выдачей и возвратами ещё $'+n+'. Покупки не уменьшают уже зачтённую выручку.':'Earn another $'+n+' from pickups and returns. Purchases do not reduce the revenue already counted.'):(ru?'Оставь в кассе ещё $'+n+' к моменту переезда. Это текущий остаток после покупок, а не вся заработанная сумма.':'Keep another $'+n+' in cash for departure. This is your balance after purchases, not lifetime earnings.');
      else if(key==='house')h[key]=ru?'Продолжай сюжет ремонта дома между сменами. Осталось этапов: '+n+'. Закончить ремонт нужно до двух заключительных смен.':'Continue the house renovation story between shifts: '+n+' stages remain. Finish repairs before the final two shifts.';
      else if(key==='restoredShifts')h[key]=checks.house&&!checks.house.met?(ru?'Сначала закончи все пять ремонтов дома; только затем начнут считаться эти две смены.':'Finish all five house renovations first; these two shifts count afterwards.'):(ru?'Дом готов. Заверши в нём ещё смен: '+n+'.':'The house is ready. Finish '+n+' more shifts there.');
      else if(key==='townBasement')h[key]=ru?'Продолжай сюжет подвала между сменами. Осталось помещений: '+n+'. Если мини-игра не даётся, в её меню есть пропуск.':'Continue the basement story between shifts: '+n+' rooms remain. Use Skip in the minigame menu if needed.';
      else if(key==='townRepairs')h[key]=ru?'Продолжай ремонт ПВЗ между сменами и выбирай улучшения. Осталось этапов: '+n+'.':'Continue renovating between shifts and choose improvements: '+n+' stages remain.';
      else if(key==='townRestoredShifts')h[key]=checks.townRepairs&&!checks.townRepairs.met?(ru?'Сначала закончи пять улучшений ПВЗ; затем проведи две смены в готовом помещении.':'Finish all five improvements first, then work two shifts in the renovated premises.'):(ru?'ПВЗ готов. Заверши ещё смен: '+n+'.':'The premises are ready. Finish '+n+' more shifts.');
      else if(key==='promotion')h[key]=!q.introduced?(ru?'Заверши первую смену и разговор о продвижении.':'Finish the first shift and the promotion conversation.'):(ru?'Подними рейтинг до ★'+q.minimum+' и продолжай сюжет между сменами, чтобы состоялся визит блогера.':'Reach rating ★'+q.minimum+' and continue the story between shifts for the blogger’s visit.');
      else if(key==='ai')h[key]=ru?'После разговора о технологиях открой магазин и купи ИИ-помощника.':'After the technology conversation, open the shop and buy the AI assistant.';
      else if(key==='network')h[key]=ru?'Выполни задание на второй ПВЗ и накопи сумму, указанную ниже. Затем нажми «Открыть ПВЗ в центре». Если филиал закрыт, сначала восстанови его.':'Complete the second-branch quest and save the amount shown below, then choose Open downtown pickup point. Restore a closed branch first.';
      else if(['outskirts','center'].includes(key))h[key]=ru?'Работай обоими ПВЗ. Этому филиалу нужны смены подряд с рейтингом не ниже ★'+q.minimum+'. Осталось: '+n+'.':'Run both branches: this branch needs '+n+' more consecutive shifts rated ★'+q.minimum+' or above.';
    }
    let extra='';
    if(!finished&&chapter==='city'&&!ready){
      if(center&&!centerIntroSeen)extra=ru?'Закончи вступительный разговор в центре.':'Finish the downtown introduction.';
      else if(!technologySeen&&!center)extra=ru?'Продолжай сюжет между сменами: впереди знакомство с ИИ-помощником.':'Continue the story between shifts to meet the AI assistant.';
      else if(aiLevel===0&&!checks.ai)extra=ru?'Купи ИИ-помощника в магазине.':'Buy the AI assistant in the shop.';
      else if(!aiIntroduced)extra=ru?'Закончи разговор с ИИ-помощником.':'Finish the conversation with the AI assistant.';
    }
    if(!finished&&playing)extra=ru?'Перед переходом закончи текущую смену во всех работающих ПВЗ.':'Finish the current shift in every working branch before moving on.';
    return {hints:h,extra};
  }
  function map({lang = 'en', chapter = 1, district = null, objectives = [], canAdvance = false, finished = false, extraHint=''} = {}) {
    const w = locale(lang), current = chapterIndex(chapter);
    const locations = [w.village, w.town, w.city, w.capital];
    // The whole landscape is visible, but the route names only locations the
    // player has reached. The map artwork deliberately contains no markers.
    const steps = locations.slice(0,current+1).map((label, index) => {
      const state = index < current ? 'done' : 'current';
      const status = state === 'done' ? w.completed : w.current;
      return '<li class="campaignRoute__step campaignRoute__step--' + state + '"' +
        (state === 'current' ? ' aria-current="step"' : '') + '><span class="campaignRoute__number" aria-hidden="true">' +
        (state === 'done' ? '✓' : index + 1) + '</span><span class="campaignRoute__text"><b>' + escape(label) +
        '</b><small>' + escape(status) + '</small></span></li>';
    }).join('');
    const list = Array.isArray(objectives) ? objectives.filter(goal=>goal&&typeof goal==='object').sort((a,b)=>Number(!!a.done)-Number(!!b.done)) : [];
    const goals = list.map(goal => {
      const item = goal && typeof goal === 'object' ? goal : {};
      return '<li class="campaignGoal' + (item.done ? ' campaignGoal--done' : '') + '"><span class="campaignGoal__mark" aria-hidden="true">' +
        (item.done ? '✓' : '○') + '</span><span class="campaignGoal__copy"><b>' + escape(item.label) + '</b>' +
        (item.progress === undefined || item.progress === null || item.progress === '' ? '' : '<small>' + escape(item.progress) + '</small>') +
        (!item.done&&item.hint?'<p class="campaignGoalHint">'+escape(item.hint)+'</p>':'')+
        '<span class="campaignSrOnly">' + escape(item.done ? w.goalDone : w.goalPending) + '</span></span></li>';
    }).join('');
    const advance = canAdvance && !finished ? action('campaignAdvance', current === 0 ? w.advance : current === 2 && district === 'outskirts' ? w.moveCenter : w.finish) : '';
    const crop = '0 0 1024 576', alt = w.map;
    const districtLabel=current === 2 && district === 'center' ? w.cityCenter : current === 2 && district === 'outskirts' ? w.cityOutskirts : '';
    const pending=list.filter(goal=>!goal.done).length,ru=lang==='ru';
    const notice=finished?'':canAdvance?(ru?'Все условия выполнены. Можно переходить дальше — нажми кнопку внизу карты.':'All requirements are met. Use the button below to move on.'):
      (pending?(ru?'Для перехода осталось целей: '+pending+'. Сейчас: '+list.find(goal=>!goal.done).label+'.':'Requirements remaining: '+pending+'. Next: '+list.find(goal=>!goal.done).label+'.'):'')+(extraHint?' '+extraHint:'');
    return '<section class="campaignScreen" aria-labelledby="campaign-map-title"><h2 id="campaign-map-title">' + escape(w.map) + '</h2>' +
      (notice?'<p class="campaignNextStep" role="status">'+escape(notice.trim())+'</p>':'')+
      (districtLabel ? '<p>' + escape(districtLabel) + '</p>' : '') +
      '<div class="campaignMapArt"><svg role="img" aria-label="' + escape(alt) + '" viewBox="' + crop + '" xmlns="http://www.w3.org/2000/svg"><image href="assets/campaign/journey-map-unmarked-20261112.jpg" width="1024" height="576" /></svg></div>' +
      '<ol class="campaignRoute" aria-label="' + escape(w.map) + '">' + steps + '</ol>' +
      '<h3>' + escape(w.goals) + '</h3><ul class="campaignGoals">' + goals + '</ul>' +
      '<div class="campaignActions">' + advance + action('campaignContinue', w.continue, 'secondary') + '</div></section>';
  }
  function choose({lang = 'en', staff = []} = {}) {
    const w = locale(lang), people = Array.isArray(staff) ? staff : [];
    const choices = people.filter(person => person && (typeof person.id === 'string' || Number.isSafeInteger(person.id)))
      .map(person => '<li>' + action('campaignSelect', person.label ?? person.id, 'choice', person.id) + '</li>').join('');
    return '<section class="campaignScreen campaignChoice" aria-labelledby="campaign-choose-title"><h2 id="campaign-choose-title">' +
      escape(w.chooseTitle) + '</h2><p>' + escape(w.chooseHelp) + '</p>' + (choices ? '<ul class="campaignChoice__list">' + choices + '</ul>' :
      '<p class="campaignChoice__empty">' + escape(w.noStaff) + '</p>' + action('campaignRescue', w.rescue, 'choice')) + '<div class="campaignActions">' +
      '<button type="button" class="campaignButton campaignButton--secondary" data-a="campaignContinue" disabled aria-disabled="true">' + escape(w.back) + '</button>' + '</div></section>';
  }
  function dialogue({lang = 'en', speaker = '', text = '', portrait = '', location = 'village', ownedHouse = false, townChoices = null, buttonLabel, reward = ''} = {}) {
    const w = locale(lang), path = Object.prototype.hasOwnProperty.call(portraitPaths, portrait) ? portraitPaths[portrait] : '';
    const img = path ? '<img class="campaignDialogue__portrait campaignDialogue__portrait--' + escape(portrait) + '" src="' + path + '" alt="" loading="eager" decoding="async">' : '';
    const villageHouse = location === 'village' && ownedHouse;
    const townHouse=location==='town'&&Array.isArray(townChoices)&&townChoices.length>0;
    const backdrop = villageHouse ? '<canvas class="campaignDialogue__house" aria-hidden="true"></canvas>' : townHouse&&globalThis.PptTownUI?PptTownUI.canvas(townChoices,'campaignDialogue__town-house'):'';
    return '<section class="campaignScreen campaignDialogue" role="dialog" aria-modal="true" aria-label="' + escape(speaker || w.next) + '">' +
      '<div class="campaignDialogue__scene campaignDialogue__scene--' + (villageHouse ? 'owned' : townHouse?'townOwned':location === 'capital' ? 'capital' : location === 'city-center' ? 'city-center' : location === 'city' ? 'city' : location === 'town' ? 'town' : 'village') + '">' + backdrop + '<div class="campaignDialogue__tools"><button type="button" data-a="dialogueLanguage" class="campaignDialogue__tool" aria-label="' + (lang === 'ru' ? 'Сменить язык' : 'Change language') + '">' + (lang === 'ru' ? 'EN' : 'RU') + '</button><button type="button" data-a="dialoguePause" class="campaignDialogue__tool" aria-label="' + (lang === 'ru' ? 'Пауза' : 'Pause') + '">Ⅱ</button></div>' + img + '</div><div class="campaignDialogue__box">' +
      (speaker ? '<strong class="campaignDialogue__speaker">' + escape(speaker) + '</strong>' : '') +
      '<p class="campaignDialogue__text" data-dialogue-text="true" aria-label="' + escape(text) + '">' + escape(text) + '</p><div class="campaignDialogue__actions">' + (reward ? '<span class="campaignDialogue__reward">' + escape(reward) + '</span>' : '') + action('campaignSceneNext', buttonLabel || w.next, 'next') + '</div></div></section>';
  }
  // Pure state so pause, language repaint and reload never mutate story data.
  function createTypewriter({charactersPerSecond = 42} = {}) {
    let key = null, chars = [], position = 0;
    const speed = Number.isFinite(charactersPerSecond) && charactersPerSecond > 0 ? charactersPerSecond : 42;
    function begin(nextKey, text, reduced = false) {
      if (key !== nextKey) { key = nextKey; chars = Array.from(String(text ?? '')); position = 0; }
      if (reduced) position = chars.length;
      return snapshot();
    }
    function tick(dt) { if (Number.isFinite(dt) && dt > 0) position = Math.min(chars.length, position + dt * speed); return snapshot(); }
    function reveal() { position = chars.length; return snapshot(); }
    function reset() { key = null; chars = []; position = 0; }
    function snapshot() { return {text: chars.slice(0, Math.floor(position)).join(''), complete: position >= chars.length}; }
    return Object.freeze({begin, tick, reveal, reset, snapshot});
  }
  return Object.freeze({map, choose, dialogue, createTypewriter, roleAdvice, teamGuide, goalHints});
})();
