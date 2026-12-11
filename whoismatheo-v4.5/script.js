const CONFIG = {
  discordUserId: "1356268956398387423",
  dedicationMessage: ""
};
const LANGS = ["en","es","ru","de","fr"];
const T = {
 home:["home","inicio","главная","start","accueil"],
 about:["about me","sobre mí","обо мне","über mich","à propos"],
 music:["music","música","музыка","musik","musique"],
 theme:["Toggle theme","Cambiar tema","Сменить тему","Thema wechseln","Changer de thème"],
 language:["Language","Idioma","Язык","Sprache","Langue"],
 presence:["discord presence","presencia en discord","статус в discord","discord-präsenz","présence discord"],
 connecting:["connecting","conectando","подключение","verbinde","connexion"],
 live:["real time","tiempo real","онлайн","echtzeit","temps réel"],
 reconnecting:["reconnecting","reconectando","переподключение","verbinde neu","reconnexion"],
 unavailable:["unavailable","no disponible","недоступно","nicht verfügbar","indisponible"],
 notConfigured:["Discord ID not set","ID de Discord sin configurar","ID Discord не задан","Discord-ID nicht gesetzt","ID Discord non défini"],
 online:["online","en línea","в сети","online","en ligne"],
 idle:["idle","ausente","нет на месте","abwesend","inactif"],
 dnd:["do not disturb","no molestar","не беспокоить","bitte nicht stören","ne pas déranger"],
 offline:["offline","desconectado","не в сети","offline","hors ligne"],
 noActivity:["no current activity","sin actividad actual","нет активности","keine aktuelle Aktivität","aucune activité"],
 listeningSp:["Listening to Spotify", "Escuchando Spotify", "Слушает Spotify", "Hört Spotify", "Écoute Spotify"],
 listening:["listening to spotify","escuchando spotify","слушает spotify","hört spotify","écoute spotify"],
 aboutTitle:["a bit of everything, I guess.","un poco de todo, supongo.","понемногу обо всём, наверное.","ein bisschen von allem, schätze ich.","un peu de tout, je suppose."],
 aboutP1:["I don’t always know what I’m doing, but I almost always end up finding something interesting.","No siempre sé qué estoy haciendo, pero casi siempre termino encontrando algo interesante.","Я не всегда понимаю, что делаю, но почти всегда в итоге нахожу что-нибудь интересное.","Ich weiß nicht immer, was ich gerade tue, aber fast immer finde ich am Ende etwas Interessantes.","Je ne sais pas toujours ce que je fais, mais je finis presque toujours par trouver quelque chose d’intéressant."],
 aboutP2:["I like ideas that appear out of nowhere, conversations that drag on for no reason, and those small things that make an ordinary day feel different.","Me gustan las ideas que aparecen de la nada, las conversaciones que se alargan sin motivo y esas pequeñas cosas que hacen que un día normal sea diferente.","Мне нравятся идеи, которые появляются из ниоткуда, разговоры, которые затягиваются без всякой причины, и те маленькие мелочи, которые делают обычный день особенным.","Ich mag Ideen, die aus dem Nichts auftauchen, Gespräche, die sich ohne Grund in die Länge ziehen, und diese kleinen Dinge, die einen normalen Tag anders machen.","J’aime les idées qui surgissent de nulle part, les conversations qui s’éternisent sans raison, et ces petites choses qui rendent un jour ordinaire différent."],
 aboutClose:["Under construction, like everyone else.","En construcción, como todo el mundo.","В разработке, как и все мы.","Im Aufbau, wie alle anderen auch.","En construction, comme tout le monde."],
 hint:["no presence received — join discord.gg/lanyard","sin datos de presencia — únete a discord.gg/lanyard","нет данных о статусе — вступите на discord.gg/lanyard","keine Präsenzdaten — tritt discord.gg/lanyard bei","aucune donnée de présence — rejoins discord.gg/lanyard"],
 seek:["Seek","Buscar","Перемотка","Suchen","Position"],
 play:["Play","Reproducir","Играть","Abspielen","Lecture"],
 pause:["Pause","Pausa","Пауза","Pause","Pause"],
 volume:["Volume","Volumen","Громкость","Lautstärke","Volume"],
 noTrack:["no track configured","sin canción configurada","трек не настроен","kein Titel eingestellt","aucun titre configuré"],
 playing:["playing","reproduciendo","играет","spielt","lecture"],
 paused:["paused","en pausa","пауза","pausiert","en pause"],
 tapToPlay:["tap play to start music","pulsa play para iniciar la música","нажмите play, чтобы включить музыку","Play drücken, um Musik zu starten","appuie sur lecture pour lancer la musique"],
 loadError:["couldn't load audio","no se pudo cargar el audio","не удалось загрузить аудио","Audio konnte nicht geladen werden","impossible de charger l'audio"],
 letterFor:["a letter for","una carta para","письмо для","ein Brief für","une lettre pour"],
 dedication:["Some people pass through the screen like just another notification, and some stay because they truly change the meaning of your days. You are one of the latter. Thank you for the conversations that dragged on without planning to, for always being there, and for always supporting me without ever asking for anything in return. If I had to set aside an exclusive space among so much noise, screens and projects, this corner is the one I keep for you: a permanent place for someone who is worth it. Thank you for the friendship, Take.\n\n— Matheo",
  "Hay quienes pasan por la pantalla como una notificación más, y hay quienes se quedan porque de verdad le cambian el sentido a los días. Tú eres de los segundos. Gracias por las charlas que se alargaban sin planearlo, por estar siempre presente y por apoyar siempre, sin necesidad de pedir nada a cambio. Si tuviera que apartar un espacio exclusivo entre tanto ruido, pantallas y proyectos, este rincón es el que guardo para ti: un lugar permanente para alguien que vale la pena. Gracias por la amistad, Take.\n\n— Matheo",
  "Одни проходят по экрану как очередное уведомление, а другие остаются, потому что по-настоящему меняют смысл дней. Ты из вторых. Спасибо за разговоры, которые затягивались сами собой, за то, что ты всегда рядом, и за то, что всегда поддерживаешь, ничего не прося взамен. Если бы мне нужно было выделить особое место среди столького шума, экранов и проектов, этот уголок я берегу для тебя: постоянное место для человека, который этого достоин. Спасибо за дружбу, Take.\n\n— Matheo",
  "Manche ziehen am Bildschirm vorbei wie eine weitere Benachrichtigung, und manche bleiben, weil sie den Tagen wirklich einen neuen Sinn geben. Du gehörst zu den Letzteren. Danke für die Gespräche, die sich ungeplant in die Länge zogen, dafür, dass du immer da bist, und dafür, dass du mich immer unterstützt, ohne je etwas zurückzuverlangen. Wenn ich zwischen all dem Lärm, den Bildschirmen und Projekten einen exklusiven Platz reservieren müsste, wäre diese Ecke der, den ich für dich aufbewahre: ein dauerhafter Ort für jemanden, der es wert ist. Danke für die Freundschaft, Take.\n\n— Matheo",
  "Il y a ceux qui traversent l’écran comme une notification de plus, et ceux qui restent parce qu’ils changent vraiment le sens des journées. Tu fais partie des seconds. Merci pour les discussions qui s’éternisaient sans que personne l’ait prévu, pour ta présence constante et pour ton soutien de toujours, sans jamais rien demander en retour. Si je devais réserver un espace exclusif au milieu de tant de bruit, d’écrans et de projets, ce petit coin est celui que je garde pour toi : un lieu permanent pour quelqu’un qui en vaut la peine. Merci pour l’amitié, Take.\n\n— Matheo"],
 placeholder:["Your message goes here.","Tu mensaje va aquí.","Ваше сообщение здесь.","Deine Nachricht kommt hierher.","Ton message va ici."],
 close:["Close","Cerrar","Закрыть","Schließen","Fermer"],
 secret:["Open the letter for iTake","Abrir la carta para iTake","Открыть письмо для iTake","Brief für iTake öffnen","Ouvrir la lettre pour iTake"],
 mute:["Mute music", "Silenciar música", "Отключить звук музыки", "Musik stummschalten", "Couper le son de la musique"],
 unmute:["Turn sound on", "Activar sonido", "Включить звук", "Ton einschalten", "Activer le son"],
 nothingPlaying:["nothing playing right now", "nada sonando ahora", "сейчас ничего не играет", "gerade wird nichts abgespielt", "rien en lecture pour le moment"],
 history:["recently played", "escuchado recientemente", "недавно прослушано", "zuletzt gehört", "écouté récemment"],
 prev:["Previous","Anterior","Назад","Zurück","Précédent"],
 next:["Next","Siguiente","Вперёд","Weiter","Suivant"],
 song:["Song","Canción","Песня","Titel","Titre"],
 duration:["Duration","Duración","Длительность","Dauer","Durée"],
 badges:["Badges","Insignias","Значки","Abzeichen","Badges"],
 b_staff:["Discord Staff","Personal de Discord","Сотрудник Discord","Discord-Mitarbeiter","Employé Discord"],
 b_partner:["Partnered Server Owner","Propietario de servidor asociado","Владелец партнёрского сервера","Partner-Server-Inhaber","Propriétaire de serveur partenaire"],
 b_hypesquadEvents:["HypeSquad Events","Eventos de HypeSquad","События HypeSquad","HypeSquad Events","Événements HypeSquad"],
 b_bugHunter1:["Bug Hunter","Cazador de errores","Охотник за багами","Bug-Jäger","Chasseur de bugs"],
 b_bugHunter2:["Bug Hunter (Gold)","Cazador de errores (oro)","Охотник за багами (золото)","Bug-Jäger (Gold)","Chasseur de bugs (or)"],
 b_hypesquadBravery:["HypeSquad Bravery","HypeSquad Bravery","HypeSquad Bravery","HypeSquad Bravery","HypeSquad Bravery"],
 b_hypesquadBrilliance:["HypeSquad Brilliance","HypeSquad Brilliance","HypeSquad Brilliance","HypeSquad Brilliance","HypeSquad Brilliance"],
 b_hypesquadBalance:["HypeSquad Balance","HypeSquad Balance","HypeSquad Balance","HypeSquad Balance","HypeSquad Balance"],
 b_earlySupporter:["Early Supporter","Seguidor temprano","Ранний сторонник","Früher Unterstützer","Soutien de la première heure"],
 b_verifiedDeveloper:["Early Verified Bot Developer","Desarrollador de bots verificado temprano","Ранний верифицированный разработчик ботов","Früher verifizierter Bot-Entwickler","Développeur de bots certifié de la première heure"],
 b_certifiedModerator:["Moderator Programs Alumni","Exalumno del programa de moderadores","Выпускник программы модераторов","Ehemaliger des Moderatorenprogramms","Ancien du programme de modération"],
 b_activeDeveloper:["Active Developer","Desarrollador activo","Активный разработчик","Aktiver Entwickler","Développeur actif"],
 historyEmpty:["no recent plays to show yet", "aún no hay reproducciones recientes que mostrar", "пока нет недавних прослушиваний", "noch keine zuletzt gehörten Titel", "aucune écoute récente à afficher pour le moment"],
 historyError:["recent plays are unavailable right now", "las reproducciones recientes no están disponibles ahora", "недавние прослушивания сейчас недоступны", "zuletzt Gehörtes ist gerade nicht verfügbar", "les écoutes récentes sont indisponibles pour le moment"],
 openSpotify:["Open in Spotify", "Abrir en Spotify", "Открыть в Spotify", "In Spotify öffnen", "Ouvrir dans Spotify"],
 loading:["loading", "cargando", "загрузка", "lädt", "chargement"],
 sections:["sections", "secciones", "разделы", "Bereiche", "sections"],
 back:["back", "atrás", "назад", "zurück", "retour"],
 themeDark:["Dark", "Oscuro", "Тёмная", "Dunkel", "Sombre"],
 themeLight:["Light", "Claro", "Светлая", "Hell", "Clair"],
 themeSystem:["System", "Sistema", "Системная", "System", "Système"],
 minimize:["Minimize", "Minimizar", "Свернуть", "Minimieren", "Réduire"],
 zoom:["Zoom", "Ampliar", "Развернуть", "Zoomen", "Agrandir"],
 resize:["Resize window", "Cambiar tamaño de la ventana", "Изменить размер окна", "Fenstergröße ändern", "Redimensionner la fenêtre"],
 playedAt:["Played", "Escuchado", "Прослушано", "Gehört", "Écouté"],
 mcProfile:["minecraft profile", "perfil de minecraft", "профиль minecraft", "Minecraft-Profil", "profil minecraft"],
 mcStateIdle:["idle", "en espera", "ожидание", "bereit", "en attente"],
 mcUsername:["username", "usuario", "имя пользователя", "Benutzername", "nom d’utilisateur"],
 mcEdition:["edition", "edición", "издание", "Edition", "édition"],
 mcJava:["java edition", "java edition", "java edition", "Java Edition", "java edition"],
 mcModel:["model", "modelo", "модель", "Modell", "modèle"],
 mcSlim:["alex · slim arms", "alex · brazos finos", "alex · тонкие руки", "alex · schmale Arme", "alex · bras fins"],
 mcClassic:["steve · classic arms", "steve · brazos clásicos", "steve · классические руки", "steve · klassische Arme", "steve · bras classiques"],
 mcCapes:["capes", "capas", "плащи", "Umhänge", "capes"],
 mcServer:["favorite server", "servidor favorito", "любимый сервер", "Lieblingsserver", "serveur favori"],
 mcPreview:["skin preview", "vista previa de la skin", "предпросмотр скина", "Skin-Vorschau", "aperçu du skin"],
 mcCopy:["copy", "copiar", "копировать", "kopieren", "copier"],
 mcCopied:["copied", "copiado", "скопировано", "kopiert", "copié"],
 mcCopyFail:["failed", "falló", "не удалось", "fehlgeschlagen", "échec"],
 mcPause:["pause", "pausar", "пауза", "pausieren", "pause"],
 mcRotate:["rotate", "girar", "вращать", "drehen", "pivoter"],
 mcNoCapes:["no official capes on this account", "esta cuenta no tiene capas oficiales", "на этом аккаунте нет официальных плащей", "dieses Konto hat keine offiziellen Umhänge", "aucune cape officielle sur ce compte"],
 mcNoServer:["no favorite server set", "sin servidor favorito", "любимый сервер не задан", "kein Lieblingsserver festgelegt", "aucun serveur favori défini"],
 mcNoCape:["no cape", "sin capa", "без плаща", "kein Umhang", "sans cape"],
 mcCapeOfficial:["official cape", "capa oficial", "официальный плащ", "offizieller Umhang", "cape officielle"],
 mcCapeWord:["cape", "capa", "плащ", "Umhang", "cape"],
 mcEquipped:["equipped", "equipada", "надет", "angelegt", "équipée"],
 mcFront:["front", "frente", "спереди", "vorne", "face"],
 mcSide:["side", "lado", "сбоку", "seitlich", "côté"],
 mcBack:["back", "espalda", "сзади", "hinten", "dos"],
 mcView:["view", "vista", "вид", "Ansicht", "vue"],
 mcErrProfile:["minecraft profile unavailable right now", "el perfil de minecraft no está disponible ahora", "профиль minecraft сейчас недоступен", "Minecraft-Profil ist gerade nicht verfügbar", "le profil minecraft est indisponible pour le moment"],
 mcNoSkin:["no skin texture on this account", "esta cuenta no tiene textura de skin", "на этом аккаунте нет текстуры скина", "dieses Konto hat keine Skin-Textur", "aucune texture de skin sur ce compte"],
 mc3dFail:["3d viewer unavailable on this device", "el visor 3d no está disponible en este dispositivo", "3D-просмотр недоступен на этом устройстве", "3D-Ansicht auf diesem Gerät nicht verfügbar", "visionneuse 3d indisponible sur cet appareil"],
 mcCanvas:["3d model of the minecraft skin, drag to rotate", "modelo 3d de la skin de minecraft, arrastra para girar", "3D-модель скина minecraft, перетащите, чтобы повернуть", "3D-Modell des Minecraft-Skins, zum Drehen ziehen", "modèle 3d du skin minecraft, fais glisser pour tourner"],
};
const $ = s => document.querySelector(s);
const store = { get: k => { try { return localStorage.getItem(k); } catch(e){ return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch(e){} } };
let lang = store.get("lang"); if (!LANGS.includes(lang)) lang = "en";
const tr = k => (T[k] || [])[LANGS.indexOf(lang)] || k;
function applyStaticText(){
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach(e => e.textContent = tr(e.dataset.i18n));
  document.querySelectorAll("[data-i18n-label]").forEach(e => e.setAttribute("aria-label", tr(e.dataset.i18nLabel)));
  document.querySelectorAll("[data-i18n-title]").forEach(e => e.title = tr(e.dataset.i18nTitle));
}
applyStaticText();
let conn = CONFIG.discordUserId ? "connecting" : "notConfigured", pres = null;
let apiNow = null, apiNowAt = 0, lastDcId;

function setText(el, t){ if (el.textContent === t) return; el.textContent = t; if (!el.dataset.rdy){ el.dataset.rdy = 1; return; } el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); }
let avBad = "", bannerBad = "", spT, histT, prof = null, profFails = 0, profT;
const TRACK_RE = /^[A-Za-z0-9]{22}$/;
function spotifyActivity(d){
  const a = d && Array.isArray(d.activities) ? d.activities.find(x => x && x.type === 2 && (x.id === "spotify:1" || x.name === "Spotify")) : null; if (!a || !a.details) return null;
  const img = String((a.assets && a.assets.large_image) || "").replace(/^spotify:/, "");
  return { song: a.details, artist: a.state || "", album: (a.assets && a.assets.large_text) || "", track_id: a.sync_id || "", album_art_url: /^[A-Za-z0-9]{20,}$/.test(img) ? "https://i.scdn.co/image/" + img : "", timestamps: a.timestamps || {} };
}
function spotifyOf(d){
  const s = (d && d.listening_to_spotify && d.spotify) || spotifyActivity(d); if (!s || typeof s !== "object" || !s.song) return null;
  const id = TRACK_RE.test(String(s.track_id || "")) ? s.track_id : "", st = +(s.timestamps && s.timestamps.start) || 0, en = +(s.timestamps && s.timestamps.end) || 0;
  return { id, title: String(s.song), artists: String(s.artist || "").split(";").map(x => x.trim()).filter(Boolean).join(", "), album: String(s.album || ""),
    cover: /^https:\/\//.test(s.album_art_url || "") ? s.album_art_url : "", url: id ? "https://open.spotify.com/track/" + id : "", startMs: st, endMs: en > st ? en : 0 };
}
const safeUrl = u => /^https:\/\/(cdn\.discordapp\.com|media\.discordapp\.net)\//.test(u || "") ? u : "";
let favSrc = "";
function setFavicon(u){ if (!u || u === favSrc) return; favSrc = u;
  const put = h => { try { const l = $("#favicon"); l.setAttribute("href", h); l.removeAttribute("type"); } catch(e){} };
  put(u);
  if (typeof Image === "undefined") return;
  try { const im = new Image(); im.crossOrigin = "anonymous";
    im.onload = () => { try { const c = document.createElement("canvas"), n = 128, r = 30; c.width = c.height = n; const x = c.getContext("2d");
      x.beginPath(); x.moveTo(r, 0); x.arcTo(n, 0, n, n, r); x.arcTo(n, n, 0, n, r); x.arcTo(0, n, 0, 0, r); x.arcTo(0, 0, n, 0, r); x.closePath(); x.clip(); x.drawImage(im, 0, 0, n, n);
      if (favSrc === u) put(c.toDataURL("image/png")); } catch(e){} };
    im.src = u.replace(/size=\d+/, "size=128"); } catch(e){} }
function renderBanner(){
  const box = $("#banner"), img = $("#banner-img"), b = prof && prof.banner;
  const src = b ? safeUrl(still ? b.staticUrl : b.url) : "", acc = prof && /^#[0-9a-f]{6}$/i.test(prof.accentColor || "") ? prof.accentColor : "";
  box.style.setProperty("--acc", acc);
  box.dataset.acc = !src && acc ? "1" : "0";
  if (src && src !== bannerBad){ if (img.getAttribute("src") !== src) img.src = src; img.hidden = false; box.dataset.has = "1"; } else { img.hidden = true; box.dataset.has = "0"; }
}
function bioText(){
  const raw = (pres && pres.kv && pres.kv.bio) || (prof && prof.bio) || ""; if (typeof raw !== "string") return "";
  return raw.replace(/\\n/g, "\n").replace(/\r\n?/g, "\n").trim().slice(0, 600);
}
function bioNodes(t){
  const out = [], re = /(\*\*[^*\n]+\*\*|~~[^~\n]+~~|`[^`\n]+`|\*[^*\n]+\*|_[^_\n]+_)/g; let last = 0, m;
  const add = (tag, txt) => { const e = document.createElement(tag); e.textContent = txt; out.push(e); };
  while ((m = re.exec(t))){ if (m.index > last) out.push(t.slice(last, m.index)); const x = m[0];
    if (x.startsWith("**")) add("b", x.slice(2, -2)); else if (x.startsWith("~~")) add("s", x.slice(2, -2)); else if (x[0] === "`") add("code", x.slice(1, -1)); else add("i", x.slice(1, -1)); last = m.index + x.length; }
  if (last < t.length) out.push(t.slice(last)); return out;
}
let bioKey = "";
function renderBio(){
  const el = $("#bio"), t = bioText(); el.hidden = !t; if (t === bioKey) return; bioKey = t;
  el.replaceChildren(...(t ? bioNodes(t) : []));
}
function renderBadges(){
  const list = (prof && Array.isArray(prof.badges) ? prof.badges : []).filter(k => T["b_" + k]), ul = $("#badges");
  ul.hidden = !list.length; ul.setAttribute("aria-label", tr("badges"));
  ul.replaceChildren(...list.map(k => { const li = document.createElement("li"); li.textContent = tr("b_" + k); return li; }));
}
function renderPresence(){
  setText($("#conn-text"), tr(conn)); $("#conn-dot").dataset.s = conn; $("#discord").dataset.c = conn;
  const d = pres, u = (d && d.discord_user) || {}, st = d ? d.discord_status : "offline";
  $("#st-dot").dataset.s = st;
  setText($("#status"), d ? tr(st) : tr(conn === "live" ? "offline" : conn));
  const nm = d ? (u.global_name || u.display_name || u.username || (prof && prof.displayName) || "—") : (prof && prof.displayName) || "—"; setText($("#name"), nm);
  const uname = (d && u.username) || (prof && prof.username) || "", un = uname && uname !== nm ? "@" + uname : ""; setText($("#uname"), un); $("#uname").hidden = !un;
  const acts = d ? d.activities || [] : [];
  const cs = acts.find(a => a.type === 4), csTxt = cs ? [(cs.emoji && !cs.emoji.id && cs.emoji.name) || "", cs.state || ""].filter(Boolean).join(" ") : "";
  setText($("#custom"), csTxt); $("#custom").hidden = !csTxt;
  const act = acts.find(a => a.type !== 4 && a.id !== "spotify:1" && a.name !== "Spotify");
  const sg = statsSong(), musicOnly = !!(d && !act && sg);
  setText($("#activity"), musicOnly ? "" : !d ? (conn === "unavailable" ? tr("hint") : "") : act ? act.name + (act.details ? " — " + act.details : "") : tr("noActivity"));
  $("#activity").style.display = musicOnly ? "none" : "";
  renderActMusic(sg);
  const lanyardAv = d && u.id && u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=128` : "";
  const av = $("#av"), src = safeUrl(prof && (still ? prof.avatarStatic : prof.avatar)) || lanyardAv;
  if (src && src !== avBad){ if (av.getAttribute("src") !== src) av.src = src; av.hidden = false; $("#av-fb").hidden = true; } else { av.hidden = true; $("#av-fb").hidden = false; }
  if (src && src !== avBad) setFavicon(prof && prof.avatarStatic ? safeUrl(prof.avatarStatic) || src : src);
  const dec = safeUrl((prof && prof.decoration) || (u.avatar_decoration_data && u.avatar_decoration_data.asset ? `https://cdn.discordapp.com/avatar-decoration-presets/${u.avatar_decoration_data.asset}.png?size=160&passthrough=true` : "")), de = $("#av-deco");
  if (dec){ if (de.getAttribute("src") !== dec) de.src = dec; de.hidden = false; } else de.hidden = true;
  renderBanner(); renderBio(); renderBadges(); renderSpotify();
}
let lastSpId = null;
function mergeSame(p, o){
  if (!o || !sameSong(p, o)) return p;
  const t = Object.assign({}, p);
  if (!t.id && o.id){ t.id = o.id; t.url = o.url || t.url; }
  if (!t.cover && o.cover) t.cover = o.cover;
  if (!t.album && o.album) t.album = o.album;
  if (!(t.startMs > 0) && o.startMs > 0){ t.startMs = o.startMs; t.endMs = o.endMs || 0; }
  return t;
}
function statsSong(){ return apiNow && apiNow.source === "statsfm" && apiNow.title && Date.now() - apiNowAt < 90000 ? apiNow : null; }
function renderActMusic(t){
  const box = $("#act-music"); box.hidden = !t; if (!t) return;
  setText($("#am-label"), tr("listeningSp"));
  const a = $("#am-song"); setText(a, t.title); if (t.url) a.href = t.url; else a.removeAttribute("href");
  setText($("#am-artist"), t.artists); setText($("#am-album"), t.album); $("#am-album").hidden = !t.album;
  const img = $("#am-art"), art = t.cover || ""; img.hidden = !art; if (art){ if (img.getAttribute("src") !== art) img.src = art; } else img.removeAttribute("src");
}
function currentSong(){
  const a = apiNow && Date.now() - apiNowAt < 90000 ? apiNow : null, d = spotifyOf(pres);
  if (a && a.source === "statsfm") return mergeSame(a, d);
  return d || a;
}
function renderSpotify(){
  const t = currentSong(), s = t ? "playing" : !pres ? (conn === "unavailable" ? "error" : "loading") : "idle", live = s === "playing", box = $("#spotify"), song = $("#sp-song"), img = $("#sp-art");
  box.classList.toggle("idle", !live); box.classList.toggle("playing", live); box.dataset.s = s;
  setText($("#sp-label"), live ? tr("listening") : s === "idle" ? tr("nothingPlaying") : s === "error" ? "Spotify · " + tr("unavailable") : tr("loading"));
  setText(song, live ? t.title : ""); if (live && t.url) song.href = t.url; else song.removeAttribute("href");
  setText($("#sp-artist"), live ? t.artists : ""); setText($("#sp-album"), live ? t.album : "");
  const art = live && t.cover; img.style.display = art ? "" : "none"; if (art && img.getAttribute("src") !== art) img.src = art;
  const sid = live ? (t.id || t.title) : null; lastSpId = sid;
  const dd = spotifyOf(pres), did = dd ? (dd.id || "") + "|" + dd.title : null; if (did !== lastDcId && lastDcId !== undefined) refreshFromLanyard(); lastDcId = did; if (typeof showHistory === "function") showHistory();
  clearInterval(spT); const pr = $(".sp-prog"), dur = live ? t.endMs - t.startMs : 0, ok = live && t.startMs > 0 && dur > 0; pr.hidden = !ok; if (!ok) return;
  const upd = () => { const el = Math.min(Math.max(Date.now() - t.startMs, 0), dur), cur = fmt(el / 1000), tot = fmt(dur / 1000), sc = `scaleX(${el / dur})`;
    $("#sp-cur").textContent = cur; $("#sp-dur").textContent = tot; $("#sp-bar").style.transform = sc; if (el >= dur) clearInterval(spT); };
  upd(); spT = setInterval(upd, 1000);
}
async function loadProfile(){
  clearTimeout(profT); if (stopped) return;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 10000); let next = 60000;
  try { const r = await fetch("/api/profile", { signal: ctl.signal, headers: { Accept: "application/json" } }); if (!r.ok) throw 0; const j = await r.json(); if (!j || !j.id) throw 0; prof = j; profFails = 0; renderPresence(); }
  catch(e){ profFails++; next = Math.min(60000, 15000 * Math.pow(2, profFails)); }
  finally { clearTimeout(to); profT = setTimeout(loadProfile, document.hidden ? 300000 : next); }
}
let ws, hb, rt, wt, tries = 0, everLive = false, stopped = false;
function connect(){
  if (!CONFIG.discordUserId || stopped || (ws && ws.readyState < 2)) return;
  clearTimeout(rt); clearTimeout(wt);
  if (everLive) conn = "reconnecting"; else if (!tries) conn = "connecting";
  renderPresence();
  let s;
  try { s = ws = new WebSocket("wss://api.lanyard.rest/socket"); } catch(e){ return retry(); }
  wt = setTimeout(() => { if (conn !== "live"){ conn = pres ? "reconnecting" : "unavailable"; renderPresence(); } }, 10000);
  s.onmessage = e => { if (s !== ws) return; let m; try { m = JSON.parse(e.data); } catch(_){ return; }
    if (m.op === 1){ clearInterval(hb); hb = setInterval(() => s.readyState === 1 && s.send('{"op":3}'), m.d.heartbeat_interval);
      s.send(JSON.stringify({ op:2, d:{ subscribe_to_id: CONFIG.discordUserId } })); }
    if (m.op === 0 && m.d && m.d.discord_user){ clearTimeout(wt); pres = m.d; conn = "live"; everLive = true; tries = 0; renderPresence(); } };
  s.onclose = () => { if (s !== ws || stopped) return; clearInterval(hb); clearTimeout(wt); retry(); };
  s.onerror = () => s.close();
}
function retry(){ conn = everLive ? "reconnecting" : "unavailable"; renderPresence(); clearTimeout(rt); rt = setTimeout(connect, Math.min(30000, 2000 * ++tries)); }
addEventListener("online", () => { tries = 0; connect(); loadHistory(); loadProfile(); });
addEventListener("pagehide", () => { clearInterval(spT); clearInterval(histT); clearTimeout(trigT); clearTimeout(followT); clearTimeout(profT); stopped = true; clearTimeout(rt); clearTimeout(wt); clearInterval(hb); if (ws) ws.close(); });
addEventListener("pageshow", e => { if (e.persisted){ stopped = false; tries = 0; connect(); startHistory(); loadProfile(); } });
$("#sp-art").onerror = e => e.target.style.display = "none";
$("#banner-img").onerror = e => { bannerBad = e.target.getAttribute("src"); renderBanner(); };
$("#av").onerror = e => { avBad = e.target.getAttribute("src"); e.target.hidden = true; $("#av-fb").hidden = false; };

const fmt = n => isFinite(n) ? Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0") : "0:00";

const lw = $("#langwrap"), lb = $("#lang"), lm = $("#lang-menu"), lo = [...lm.children]; let act = 0;
function syncLang(){ $("#lang-cur").textContent = lang.toUpperCase(); lo.forEach(o => o.setAttribute("aria-selected", o.dataset.lang === lang)); }
function setLang(c){ if (!LANGS.includes(c)) return; lang = c; try { localStorage.setItem("lang", lang); } catch(e){} applyLang(); }
function mark(i){ act = (i + lo.length) % lo.length; lo.forEach((o, j) => o.classList.toggle("act", j === act)); lm.setAttribute("aria-activedescendant", lo[act].id); }
function openLang(){ lw.classList.add("open"); lb.setAttribute("aria-expanded", "true"); lm.style.left = lm.style.right = "";
  const r = lm.getBoundingClientRect(); if (r.left < 8){ lm.style.left = "0"; lm.style.right = "auto"; }
  mark(LANGS.indexOf(lang)); lm.focus({preventScroll:true}); }
function closeLang(back){ if (!lw.classList.contains("open")) return; lw.classList.remove("open"); lb.setAttribute("aria-expanded", "false"); if (back) lb.focus(); }
lb.onclick = () => lw.classList.contains("open") ? closeLang(true) : openLang();
lb.addEventListener("keydown", e => { if (e.key === "ArrowDown" || e.key === "ArrowUp"){ e.preventDefault(); openLang(); } });
lo.forEach(o => o.addEventListener("click", () => { setLang(o.dataset.lang); closeLang(true); }));
lm.addEventListener("keydown", e => { const k = e.key;
  if (k === "ArrowDown") mark(act + 1); else if (k === "ArrowUp") mark(act - 1); else if (k === "Home") mark(0); else if (k === "End") mark(lo.length - 1);
  else if (k === "Enter" || k === " "){ setLang(lo[act].dataset.lang); closeLang(true); }
  else if (k === "Escape"){ e.stopPropagation(); closeLang(true); } else if (k === "Tab"){ closeLang(false); return; } else return;
  e.preventDefault(); });
document.addEventListener("pointerdown", e => { if (!lw.contains(e.target)) closeLang(false); });
lm.addEventListener("focusout", e => { if (!lw.contains(e.relatedTarget)) closeLang(false); });
function applyLang(){
  syncLang(); applyStaticText();
  $("#l-body").textContent = CONFIG.dedicationMessage || tr("dedication");
  renderPresence(); renderHistoryState(); refreshDates();
  [window.mcRefresh, window.deskRefresh].forEach(f => { try { f && f(); } catch(e){} });
}
const dlg = $("#letter");
$("#secret").onclick = e => { const b = e.currentTarget; b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); dlg.showModal(); vidPlay(); }; $("#close").onclick = () => dlg.close();
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
const vid = $("#l-vid") || document.createElement("video");
vid.onerror = () => dlg.classList.add("no-gif"); vid.onloadeddata = () => dlg.classList.remove("no-gif");
const vidPlay = () => { try { const p = vid.play && vid.play(); if (p && p.catch) p.catch(() => {}); } catch(e){} }, vidStop = () => { try { vid.pause && vid.pause(); } catch(e){} };
dlg.addEventListener("close", vidStop);

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (still) document.querySelectorAll("animateMotion").forEach(a => a.remove());
document.addEventListener("visibilitychange", () => document.documentElement.classList.toggle("paused", document.hidden));
try { localStorage.setItem("seen", "1"); } catch(e){}
const hist = $("#hist"), histSec = $("#history"), histMsg = $("#hist-msg"), dots = $("#car-dots"), cPrev = $("#car-prev"), cNext = $("#car-next"); let histKey = "", histState = "loading", histBusy = false, cur = 0;
const cards = () => [...hist.children];
function carState(){
  const c = cards(), n = c.length; if (!n){ cPrev.disabled = cNext.disabled = true; return; }
  cur = ((cur % n) + n) % n;
  c.forEach((li, i) => { let o = i - cur; if (o > n / 2) o -= n; else if (o < -n / 2) o += n;
    li.dataset.o = String(Math.max(-3, Math.min(3, o))); li.setAttribute("aria-current", o === 0 ? "true" : "false"); if (li.children[0]) li.children[0].tabIndex = o === 0 ? 0 : -1; });
  cPrev.disabled = cNext.disabled = n < 2;
  [...dots.children].forEach((d, i) => d.setAttribute("aria-current", i === cur ? "true" : "false"));
}
function goTo(i){ if (!cards().length) return; cur = i; carState(); }
function page(dir){ goTo(cur + dir); }
cPrev.onclick = () => page(-1); cNext.onclick = () => page(1);
hist.addEventListener("keydown", e => { if (e.key === "ArrowRight"){ e.preventDefault(); page(1); } else if (e.key === "ArrowLeft"){ e.preventDefault(); page(-1); } });
let px = null, dragged = false;
hist.addEventListener("pointerdown", e => { px = e.clientX; dragged = false; });
hist.addEventListener("pointercancel", () => { px = null; });
hist.addEventListener("pointerup", e => { if (px === null) return; const dx = e.clientX - px; px = null; if (Math.abs(dx) > 40){ dragged = true; page(dx < 0 ? 1 : -1); setTimeout(() => { dragged = false; }, 60); } });
hist.addEventListener("click", e => {
  if (dragged){ e.preventDefault(); return; }
  const li = e.target && e.target.closest ? e.target.closest("li") : null;
  if (li && li.dataset.o !== "0"){ e.preventDefault(); const k = cards().indexOf(li); if (k >= 0) goTo(k); }
});
function renderHistoryState(){
  const m = histState === "ok" ? "" : tr(histState === "loading" ? "loading" : histState === "empty" ? "historyEmpty" : "historyError");
  histMsg.textContent = m; histMsg.hidden = !m; hist.hidden = histState !== "ok"; dots.hidden = histState !== "ok" || cards().length < 2; histSec.hidden = false; histSec.dataset.s = histState;
  $("#car-prev").parentNode.hidden = histState !== "ok"; carState();
}
function whenText(iso){
  const d = new Date(iso); if (!iso || isNaN(d)) return "";
  try { return new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(d); } catch(e){ return d.toISOString().slice(0, 16).replace("T", " "); }
}
function refreshDates(){ hist.querySelectorAll("time[datetime]").forEach(t => { t.textContent = whenText(t.getAttribute("datetime")); t.title = tr("playedAt"); }); }
const norm = x => String(x || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const firstArtist = a => norm(String(a || "").split(/[,;]/)[0]);
function sameSong(a, b){
  if (!a || !b) return false;
  if (a.id && b.id) return a.id === b.id;
  const t = norm(a.title); return !!t && t === norm(b.title) && firstArtist(a.artists) === firstArtist(b.artists);
}
function uniqueSongs(items, current, max){
  const out = [];
  for (const it of Array.isArray(items) ? items : []){
    if (!it || !it.title) continue;
    if (current && sameSong(it, current)) continue;
    if (out.some(o => sameSong(o, it))) continue;
    out.push(it);
  }
  return out.slice(0, max || 10);
}
let histRaw = null;
function showHistory(){ if (histRaw) renderHistory(uniqueSongs(histRaw, currentSong(), 10)); }
function histCard(i){
  const li = document.createElement("li"), a = document.createElement("a"), cv = document.createElement("div"), t = document.createElement("strong"), r = document.createElement("span"), m = document.createElement("span");
  if (i.url){ a.href = i.url; a.target = "_blank"; a.rel = "noopener"; a.setAttribute("data-i18n-title", "openSpotify"); a.title = tr("openSpotify"); }
  cv.className = "cv";
  if (/^https:\/\//.test(i.cover || "")){ const im = document.createElement("img"); im.src = i.cover; im.alt = ""; im.width = im.height = 300; im.loading = "lazy"; im.decoding = "async"; im.onerror = () => { im.remove(); cv.classList.add("ph"); }; cv.appendChild(im); } else cv.classList.add("ph");
  t.textContent = i.title; r.className = "ar"; r.textContent = i.artists || "";
  m.className = "mt"; const ms = +i.durationMs, d = isFinite(ms) && ms >= 1000 && ms <= 6 * 3600e3 ? fmt(ms / 1000) : "", al = typeof i.album === "string" ? i.album : "";
  if (d){ const ds = document.createElement("b"); ds.textContent = d; ds.setAttribute("data-i18n-title", "duration"); ds.title = tr("duration"); m.appendChild(ds); }
  if (al){ const alb = document.createElement("em"); alb.textContent = al; m.appendChild(alb); }
  m.hidden = !d && !al;
  a.append(cv, t, r, m);
  if (i.playedAt && !isNaN(new Date(i.playedAt))){ const tm = document.createElement("time"); tm.className = "pa mono"; tm.setAttribute("datetime", i.playedAt); tm.textContent = whenText(i.playedAt); tm.title = tr("playedAt"); a.appendChild(tm); }
  li.appendChild(a); return li;
}
function renderHistory(items){
  histState = items.length ? "ok" : "empty";
  const key = items.map(i => i.id + "@" + (i.playedAt || "")).join(",");
  if (key !== histKey){ histKey = key;
    hist.replaceChildren(...items.map(histCard));
    dots.replaceChildren(...items.map((_, k) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", tr("song") + " " + (k + 1)); b.onclick = () => goTo(k); return b; }));
    cur = 0; }
  renderHistoryState();
}
const POLL_MS = 5000, TRIGGER_DELAY_MS = 400, FOLLOWUP_MS = 3000; let histQueued = false, histFails = 0, histNextAt = 0, trigT, followT;
async function loadHistory(force){ if (document.hidden) return; if (histBusy){ if (force === true) histQueued = true; return; } if (force !== true && Date.now() < histNextAt) return; histBusy = true;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 12000);
  try { const r = await fetch("/api/recent", { signal: ctl.signal, headers: { Accept: "application/json" } }); if (!r.ok) throw 0; const j = await r.json();
    if (!j || !Array.isArray(j.items)) throw 0;
    histRaw = j.items.filter(i => i && i.title && (!i.url || /^https:\/\/open\.spotify\.com\//.test(i.url)));
    const n = j.now; apiNow = n && typeof n === "object" && n.title && (!n.url || /^https:\/\/open\.spotify\.com\//.test(n.url)) ? { id: /^[A-Za-z0-9]{22}$/.test(n.id || "") ? n.id : "", title: String(n.title), artists: String(n.artists || ""), album: String(n.album || ""), cover: /^https:\/\//.test(n.cover || "") ? n.cover : "", url: n.url || "", startMs: 0, endMs: 0, source: n.source === "statsfm" ? "statsfm" : "discord" } : null; apiNowAt = Date.now();
    if (apiNow && apiNow.source === "statsfm"){ const dur = +n.durationMs, prog = +n.progressMs, age = (+r.headers.get("age") || 0) * 1000; if (dur >= 1000 && dur <= 21600000 && prog >= 0 && prog <= dur + 1000){ apiNow.startMs = apiNowAt - age - prog; apiNow.endMs = apiNow.startMs + dur; } }
    histFails = 0; histNextAt = 0; renderPresence();
    if (j.ok === false && !histRaw.length) { histRaw = null; if (histState !== "ok"){ histState = "error"; renderHistoryState(); } } else showHistory();
  } catch(e){ histFails++; histNextAt = Date.now() + Math.min(60000, POLL_MS * 2 ** Math.min(histFails, 4)); if (histState !== "ok"){ histState = "error"; renderHistoryState(); }  }
  finally { clearTimeout(to); histBusy = false; if (histQueued){ histQueued = false; loadHistory(true); } } }
function refreshFromLanyard(){
  if (document.hidden) return;
  clearTimeout(trigT); trigT = setTimeout(() => loadHistory(true), TRIGGER_DELAY_MS);
  clearTimeout(followT); followT = setTimeout(() => loadHistory(true), FOLLOWUP_MS);
}
const stopHistory = () => { clearInterval(histT); histT = 0; clearTimeout(trigT); clearTimeout(followT); histQueued = false; };
const startHistory = () => { stopHistory(); loadHistory(true); histT = setInterval(() => loadHistory(), POLL_MS); };
document.addEventListener("visibilitychange", () => { if (document.hidden) stopHistory(); else { startHistory(); loadProfile(); } });
renderHistoryState(); startHistory(); loadProfile();
[applyLang, connect].forEach(f => { try { f(); } catch(e){ console.error(e); } });
