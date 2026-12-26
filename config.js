// Дані сервера для сайту. Щоб щось змінити, достатньо відредагувати цей файл.
window.SITE = {
  open: true,         // true, коли гравці вже можуть заходити
  client: "https://drive.google.com/file/d/11yUy6tWdYR_hLul-7blgcD5xwl9CgG3N/view?usp=sharing",  // посилання на архів клієнта; null робить кнопку неактивною
  torrent: "/Lineage2-C1.torrent",  // розпакована папка клієнта торентом (scripts/make-torrent.py folder); null ховає посилання
  torrentZip: "/Lineage2-C1-client.torrent",  // архів клієнта торентом (scripts/make-torrent.py); null ховає посилання
  launcher: "/update/L2Fan.exe",  // лаунчер, який оновлює клієнт (scripts/make-update.py); null ховає кнопку
  clans: "https://play.l2fan.pp.ua/clans.json",  // список кланів, який пише сервер гри (cloud/l2-clans.py)
  clientSize: 2.15,   // розмір архіву в гігабайтах
  rates: "x3",        // рядок на головному екрані; числа в розділі «Рейти» лежать в index.html
  links: { telegram: null, discord: "https://discord.gg/Kc6HYQgzNr", instagram: null, facebook: null }  // null ховає кнопку
};
