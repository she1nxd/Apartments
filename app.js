const STORAGE_KEY = "apartment-links-listings";
const LANGUAGE_KEY = "apartment-links-language";
const PERSONAL_KEY = "apartment-links-personal-state";
const LEGACY_IMPORT_KEY = "apartment-links-shared-imported";
const REMEMBER_LOGIN_KEY = "apartment-links-remember-login";
let rememberAdminLogin = localStorage.getItem(REMEMBER_LOGIN_KEY) !== "false";
const state = {
  listings: [], personal: loadPersonalState(), legacyListings: loadLegacyListings(),
  filter: "all", sizes: [], areaMin: null, areaMax: null, search: "",
  activeMap: null, commentId: null, isAdmin: false, client: null
};
const $ = (id) => document.getElementById(id);
let mapAbortController = null;
let mapInstance = null;
const geocodeCache = new Map();
const mapTileInfoCache = new Map();
const storedMapWidth = Number(localStorage.getItem("apartment-links-map-width"));
const storedMapHeight = Number(localStorage.getItem("apartment-links-map-height"));
if (Number.isFinite(storedMapWidth) && storedMapWidth >= 280) {
  document.documentElement.style.setProperty("--map-width", `${Math.min(storedMapWidth, innerWidth * 0.68)}px`);
}
if (Number.isFinite(storedMapHeight) && storedMapHeight >= 220) {
  document.documentElement.style.setProperty("--map-height", `${Math.min(storedMapHeight, innerHeight * 0.86)}px`);
}

const translations = {
  en: {
    addApartment:"Add apartment", shortlist:"YOUR SHORTLIST",
    totalSaved:"Total saved", viewed:"Viewed", favorites:"Favorites", all:"All",
    hideFilters:"Hide filters", showFilters:"Show filters", filterApartments:"Filter apartments",
    floorArea:"Floor area", minArea:"Min m²", maxArea:"Max m²",
    minimumArea:"Minimum square meters", maximumArea:"Maximum square meters",
    atypical:"Atypical", room:"Room",
    allFieldsOptional:"Every field is optional, but fill at least one.",
    atLeastOneField:"Please fill at least one field.", selectSize:"Choose size",
    unnamedApartment:"Apartment listing", noDetails:"Details not provided",
    noFloorSize:"No floor size added",
    urlMustBeWebAddress:"Enter a web address using http:// or https://.",
    liveUpdatesUnavailable:"Live updates disconnected. Reload to see the latest apartments.",
    comments:"Comments", discussion:"DISCUSSION", noComments:"No comments yet.",
    commentPlaceholder:"Share information or ask a question...",
    map:"Map", showMap:"Show map", mapView:"MAP VIEW",
    allSizes:"All sizes", newApartment:"NEW APARTMENT", addToShortlist:"Add to your shortlist",
    listingName:"Listing name", address:"Address", monthlyRent:"Monthly rent (CZK)",
    apartmentSize:"Apartment size", listingUrl:"Listing URL",
    listingNamePlaceholder:"e.g. Sunny studio near the park", addressPlaceholder:"Address or neighborhood",
    monthlyRentPlaceholder:"25 000", floorAreaLabel:"Floor area (m²)", floorAreaPlaceholder:"e.g. 48", listingUrlPlaceholder:"example.com/listing",
    additionalInfoPlaceholder:"Pet friendly, utilities, viewings...",
    openMapy:"Open in Mapy.cz", editListing:"Edit", editApartment:"Edit apartment", saveChanges:"Save changes",
    additionalInfo:"Additional information", cancel:"Cancel", saveApartment:"Save apartment",
    ownerSignIn:"Owner sign in", signOut:"Sign out", ownerAuth:"Owner sign in", ownerEmail:"Email",
    ownerPassword:"Password", rememberLogin:"Keep me signed in on this device",
    passwordManagerNote:"Your browser may offer to save or fill these credentials.",
    signIn:"Sign in", importLegacy:"Import apartments from this browser",
    searchPlaceholder:"Search location or name", comments:"Comments", addComment:"Add a comment",
    postComment:"Post comment", viewedLabel:"Viewed", unviewed:"UNVIEWED",
    markViewed:"Mark viewed", viewListing:"View listing", noNotes:"No notes added.",
    priceNotSet:"No price added", noMatches:"No matches found", tryFilter:"Try a different search or filter.",
    noApartments:"No apartments saved yet", addStart:"Add a listing to start your shortlist."
  },
  ru: {
    addApartment:"Добавить квартиру", shortlist:"ВАШ СПИСОК",
    totalSaved:"Всего", viewed:"Просмотрено", favorites:"Избранное", all:"Все",
    hideFilters:"Скрыть фильтры", showFilters:"Показать фильтры", filterApartments:"Фильтры квартир",
    floorArea:"Площадь", minArea:"Мин. м²", maxArea:"Макс. м²",
    minimumArea:"Минимальная площадь в квадратных метрах", maximumArea:"Максимальная площадь в квадратных метрах",
    atypical:"Нестандартная планировка", room:"Комната",
    allFieldsOptional:"Все поля необязательны, но заполните хотя бы одно.",
    atLeastOneField:"Заполните хотя бы одно поле.", selectSize:"Выберите размер",
    unnamedApartment:"Объявление о квартире", noDetails:"Данные не указаны",
    noFloorSize:"Площадь не указана",
    urlMustBeWebAddress:"Введите веб-адрес, начинающийся с http:// или https://.",
    liveUpdatesUnavailable:"Связь с обновлениями потеряна. Перезагрузите страницу, чтобы увидеть последние объявления.",
    comments:"Комментарии", discussion:"ОБСУЖДЕНИЕ", noComments:"Пока нет комментариев.",
    commentPlaceholder:"Поделитесь информацией или задайте вопрос...",
    map:"Карта", showMap:"Показать карту", mapView:"КАРТА",
    allSizes:"Все размеры", newApartment:"НОВАЯ КВАРТИРА", addToShortlist:"Добавить в список",
    listingName:"Название объявления", address:"Адрес", monthlyRent:"Ежемесячная аренда (CZK)",
    apartmentSize:"Размер квартиры", listingUrl:"Ссылка на объявление",
    listingNamePlaceholder:"Например, светлая студия рядом с парком", addressPlaceholder:"Адрес или район",
    monthlyRentPlaceholder:"25 000", floorAreaLabel:"Площадь (м²)", floorAreaPlaceholder:"Например, 48", listingUrlPlaceholder:"example.com/listing",
    additionalInfoPlaceholder:"Можно с животными, коммунальные услуги, просмотры...",
    openMapy:"Открыть на Mapy.cz", editListing:"Изменить", editApartment:"Изменить квартиру", saveChanges:"Сохранить изменения",
    additionalInfo:"Дополнительная информация", cancel:"Отмена", saveApartment:"Сохранить",
    ownerSignIn:"Вход владельца", signOut:"Выйти", ownerAuth:"Вход владельца", ownerEmail:"Эл. почта",
    ownerPassword:"Пароль", rememberLogin:"Не выходить из аккаунта на этом устройстве",
    passwordManagerNote:"Браузер может предложить сохранить или подставить эти данные.",
    signIn:"Войти", importLegacy:"Импортировать квартиры из этого браузера",
    searchPlaceholder:"Поиск по адресу или названию", comments:"Комментарии", addComment:"Добавить комментарий",
    postComment:"Опубликовать", viewedLabel:"Просмотрено", unviewed:"НЕ ПРОСМОТРЕНО",
    markViewed:"Отметить просмотренным", viewListing:"Открыть объявление", noNotes:"Нет дополнительных заметок.",
    priceNotSet:"Цена не указана", noMatches:"Совпадений нет", tryFilter:"Измените поиск или фильтр.",
    noApartments:"Нет сохранённых квартир", addStart:"Добавьте объявление в свой список."
  },
  uk: {
    addApartment:"Додати квартиру", shortlist:"ВАШ СПИСОК",
    totalSaved:"Усього", viewed:"Переглянуто", favorites:"Обране", all:"Усі",
    hideFilters:"Приховати фільтри", showFilters:"Показати фільтри", filterApartments:"Фільтри квартир",
    floorArea:"Площа", minArea:"Мін. м²", maxArea:"Макс. м²",
    minimumArea:"Мінімальна площа у квадратних метрах", maximumArea:"Максимальна площа у квадратних метрах",
    atypical:"Нестандартне планування", room:"Кімната",
    allFieldsOptional:"Усі поля необов’язкові, але заповніть хоча б одне.",
    atLeastOneField:"Заповніть хоча б одне поле.", selectSize:"Виберіть розмір",
    unnamedApartment:"Оголошення про квартиру", noDetails:"Дані не вказані",
    noFloorSize:"Площу не вказано",
    urlMustBeWebAddress:"Введіть вебадресу, що починається з http:// або https://.",
    liveUpdatesUnavailable:"Зв’язок з оновленнями втрачено. Перезавантажте сторінку, щоб побачити останні оголошення.",
    comments:"Коментарі", discussion:"ОБГОВОРЕННЯ", noComments:"Коментарів ще немає.",
    commentPlaceholder:"Поділіться інформацією або поставте запитання...",
    map:"Мапа", showMap:"Показати мапу", mapView:"МАПА",
    allSizes:"Усі розміри", newApartment:"НОВА КВАРТИРА", addToShortlist:"Додати до списку",
    listingName:"Назва оголошення", address:"Адреса", monthlyRent:"Щомісячна оренда (CZK)",
    apartmentSize:"Розмір квартири", listingUrl:"Посилання на оголошення",
    listingNamePlaceholder:"Наприклад, світла студія біля парку", addressPlaceholder:"Адреса або район",
    monthlyRentPlaceholder:"25 000", floorAreaLabel:"Площа (м²)", floorAreaPlaceholder:"Наприклад, 48", listingUrlPlaceholder:"example.com/listing",
    additionalInfoPlaceholder:"Можна з тваринами, комунальні послуги, перегляди...",
    openMapy:"Відкрити на Mapy.cz", editListing:"Змінити", editApartment:"Змінити квартиру", saveChanges:"Зберегти зміни",
    additionalInfo:"Додаткова інформація", cancel:"Скасувати", saveApartment:"Зберегти",
    ownerSignIn:"Вхід власника", signOut:"Вийти", ownerAuth:"Вхід власника", ownerEmail:"Ел. пошта",
    ownerPassword:"Пароль", rememberLogin:"Не виходити з облікового запису на цьому пристрої",
    passwordManagerNote:"Браузер може запропонувати зберегти або підставити ці дані.",
    signIn:"Увійти", importLegacy:"Імпортувати квартири з цього браузера",
    searchPlaceholder:"Пошук за адресою або назвою", comments:"Коментарі", addComment:"Додати коментар",
    postComment:"Опублікувати", viewedLabel:"Переглянуто", unviewed:"НЕ ПЕРЕГЛЯНУТО",
    markViewed:"Позначити переглянутим", viewListing:"Відкрити оголошення", noNotes:"Додаткових нотаток немає.",
    priceNotSet:"Ціну не вказано", noMatches:"Збігів немає", tryFilter:"Змініть пошук або фільтр.",
    noApartments:"Немає збережених квартир", addStart:"Додайте оголошення до свого списку."
  }
};

function loadLegacyListings() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}
function loadPersonalState() {
  try {
    const stored = JSON.parse(localStorage.getItem(PERSONAL_KEY) || "{}");
    return stored && typeof stored === "object" ? stored : {};
  } catch {
    return {};
  }
}
function savePersonalState() {
  localStorage.setItem(PERSONAL_KEY, JSON.stringify(state.personal));
}
const authSessionStorage = {
  getItem(key) {
    return localStorage.getItem(key) ?? sessionStorage.getItem(key);
  },
  setItem(key, value) {
    const activeStorage = rememberAdminLogin ? localStorage : sessionStorage;
    const otherStorage = rememberAdminLogin ? sessionStorage : localStorage;
    activeStorage.setItem(key, value);
    otherStorage.removeItem(key);
  },
  removeItem(key) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
};
function setStatus(message = "", isError = false) {
  const status = $("appStatus");
  $("statusMessage").textContent = message;
  status.hidden = !message && $("importLegacyButton").hidden;
  status.classList.toggle("error", isError);
}
function updateOwnerControls() {
  const copy = translations[document.documentElement.lang] || translations.en;
  $("ownerButton").textContent = state.isAdmin ? copy.signOut : copy.ownerSignIn;
  $("importLegacyButton").hidden = !state.isAdmin ||
    state.legacyListings.length === 0 ||
    getImportProgress().done;
  if (!$("statusMessage").textContent && !$("importLegacyButton").hidden) $("appStatus").hidden = false;
  else if (!$("statusMessage").textContent) $("appStatus").hidden = true;
}
function getImportProgress() {
  try {
    const progress = JSON.parse(localStorage.getItem(LEGACY_IMPORT_KEY) || "{}") || {};
    return {
      done: Boolean(progress.done),
      mapping: progress.mapping || {},
      comments: progress.comments || {}
    };
  } catch {
    return { done: false, mapping: {}, comments: {} };
  }
}
function saveImportProgress(progress) {
  localStorage.setItem(LEGACY_IMPORT_KEY, JSON.stringify(progress));
}
async function syncAdminStatus(session) {
  state.isAdmin = false;
  if (session?.user) {
    try {
      const { data, error } = await state.client.rpc("is_site_admin");
      if (error) throw error;
      state.isAdmin = data === true;
    } catch (error) {
      setStatus(`Could not check admin access: ${error.message}`, true);
    }
  }
  updateOwnerControls();
  render();
}
function personalValue(listing, key) {
  const saved = state.personal[listing.id];
  if (saved && key in saved) return saved[key];
  const legacy = state.legacyListings.find((item) => item.id === listing.id);
  return legacy?.[key] || false;
}
function setPersonalValue(listing, key, value) {
  state.personal[listing.id] = { ...state.personal[listing.id], [key]: value };
  listing[key] = value;
  savePersonalState();
}
async function refreshListings() {
  const { data: rows, error } = await state.client
    .from("apartments")
    .select("id,name,location,price,size,area,url,notes,created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;

  const ids = rows.map((row) => row.id);
  let comments = [];
  if (ids.length) {
    const result = await state.client
      .from("comments")
      .select("id,apartment_id,text,created_at")
      .in("apartment_id", ids)
      .order("created_at", { ascending: true });
    if (result.error) throw result.error;
    comments = result.data;
  }
  const commentsByApartment = new Map();
  comments.forEach((comment) => {
    const list = commentsByApartment.get(comment.apartment_id) || [];
    list.push(comment);
    commentsByApartment.set(comment.apartment_id, list);
  });
  state.listings = rows.map((row) => ({
    ...row,
    price: row.price === null || row.price === undefined ? null : String(row.price),
    area: row.area === null || row.area === undefined ? null : String(row.area),
    favorite: personalValue(row, "favorite"),
    viewed: personalValue(row, "viewed"),
    comments: commentsByApartment.get(row.id) || []
  }));
  render();
}
function subscribeToApartmentChanges() {
  state.client
    .channel("apartment-list-live-updates")
    .on("postgres_changes", {
      event: "*",
      schema: "public",
      table: "apartments"
    }, () => {
      refreshListings().catch((error) => {
        setStatus(`Could not refresh shared apartments: ${error.message}`, true);
      });
    })
    .subscribe((status, error) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        const copy = translations[document.documentElement.lang] || translations.en;
        setStatus(`${copy.liveUpdatesUnavailable}${error?.message ? ` (${error.message})` : ""}`, true);
      }
    });
}
function domainFromUrl(url) {
  if (!url) return "";
  try { return new URL(url).hostname.replace(/^www\./, ""); }
  catch { return "Listing"; }
}
function normalizeListingUrl(value) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const withProtocol = /^[a-z][a-z\d+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new Error((translations[document.documentElement.lang] || translations.en).urlMustBeWebAddress);
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error((translations[document.documentElement.lang] || translations.en).urlMustBeWebAddress);
  }
  return parsed.href;
}
function formatRent(value) {
  const number = Number(value);
  return Number.isFinite(number) ? `${number.toLocaleString("cs-CZ")} CZK` : `${value} CZK`;
}
function hasDisplayValue(value) {
  if (value === null || value === undefined) return false;
  const text = String(value).trim();
  return text !== "" && text.toLowerCase() !== "null";
}
async function lookupLocation(location, signal) {
  const language = ["en", "ru", "uk"].includes(document.documentElement.lang)
    ? document.documentElement.lang
    : "en";
  const cacheKey = `${language}:${location.trim().toLocaleLowerCase()}`;
  if (geocodeCache.has(cacheKey)) return geocodeCache.get(cacheKey);

  const apiKey = window.APARTMENT_MAPY_API_KEY?.trim();
  if (!apiKey || apiKey === "PASTE_YOUR_RESTRICTED_MAPY_KEY_HERE") {
    throw new Error("Add your restricted Mapy API key in config.js to use the map.");
  }

  for (const restrictToCzechia of [true, false]) {
    const params = new URLSearchParams({
      query: location.trim(),
      lang: language,
      limit: "10",
      apikey: apiKey
    });
    params.append("type", "regional.street");
    params.append("type", "regional.address");
    if (restrictToCzechia) params.append("locality", "cz");
    let response;
    try {
      response = await fetch(`https://api.mapy.com/v1/geocode?${params}`, {
        signal,
        headers: { Accept: "application/json" }
      });
    } catch (error) {
      if (signal.aborted) throw error;
      throw new Error("Could not reach the map service. Check your internet connection and try again.");
    }
    if (response.status === 401 || response.status === 403) {
      throw new Error("Mapy rejected the API key. Check config.js and the key's allowed services and website referrer.");
    }
    if (response.status === 429) throw new Error("Mapy API limit reached. Please wait a moment and try again.");
    if (!response.ok) throw new Error(`Mapy geocoding failed (${response.status}). Please try again.`);
    const data = await response.json();
    if (data.items?.length) {
      const result = data.items.find((item) => item.type === "regional.address") ||
        data.items.find((item) => item.type === "regional.street") ||
        data.items[0];
      geocodeCache.set(cacheKey, result);
      return result;
    }
  }
  return null;
}

async function loadMapyTileInfo(language, apiKey, signal) {
  if (mapTileInfoCache.has(language)) return mapTileInfoCache.get(language);
  const params = new URLSearchParams({ apikey: apiKey, lang: language });
  const response = await fetch(`https://api.mapy.com/v1/maptiles/basic/tiles.json?${params}`, { signal });
  if (response.status === 401 || response.status === 403) {
    throw new Error("Mapy rejected the API key for map tiles. Allow the Map tiles service for this key.");
  }
  if (!response.ok) throw new Error(`Mapy map tiles failed to load (${response.status}).`);
  const tileInfo = await response.json();
  mapTileInfoCache.set(language, tileInfo);
  return tileInfo;
}

async function loadMapForListing(listing, listingId) {
  const mapPanel = $("mapDockContent");
  if (mapAbortController) mapAbortController.abort();
  mapAbortController = new AbortController();
  const { signal } = mapAbortController;
  if (mapInstance) {
    mapInstance.remove();
    mapInstance = null;
  }
  mapPanel.innerHTML = '<p class="map-status" role="status">Finding location…</p>';
  try {
    if (!window.L) throw new Error("The map could not load. Check your internet connection and reload the page.");
    const apiKey = window.APARTMENT_MAPY_API_KEY.trim();
    const language = ["en", "ru", "uk"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
    const location = await lookupLocation(listing.location, signal);
    if (signal.aborted || state.activeMap !== listingId) return;
    if (!location) throw new Error(`Mapy could not find this address: ${listing.location}`);
    const tileInfo = await loadMapyTileInfo(language, apiKey, signal);
    if (signal.aborted || state.activeMap !== listingId) return;
    const mapElement = document.createElement("div");
    mapElement.className = "map-canvas";
    mapElement.setAttribute("role", "region");
    mapElement.setAttribute("aria-label", `Mapy map showing ${listing.location}`);
    mapPanel.replaceChildren(mapElement);
    mapInstance = window.L.map(mapElement, { scrollWheelZoom: true, wheelPxPerZoomLevel: 100 });
    const tileUrl = `https://api.mapy.com/v1/maptiles/basic/256/{z}/{x}/{y}?apikey=${encodeURIComponent(apiKey)}&lang=${language}`;
    window.L.tileLayer(tileUrl, {
      minZoom: tileInfo.minzoom || 0,
      maxZoom: tileInfo.maxzoom || 20,
      attribution: tileInfo.attribution || ""
    }).addTo(mapInstance);
    window.L.marker([location.position.lat, location.position.lon])
      .addTo(mapInstance)
      .bindPopup(listing.location)
      .openPopup();
    mapInstance.setView([location.position.lat, location.position.lon], 16);
    const logoLink = document.createElement("a");
    logoLink.className = "mapy-logo";
    logoLink.href = "https://mapy.com/";
    logoLink.target = "_blank";
    logoLink.rel = "noopener noreferrer";
    logoLink.setAttribute("aria-label", "Mapy.com");
    const logo = document.createElement("img");
    logo.src = "https://api.mapy.com/img/api/logo.svg";
    logo.alt = "Mapy.com";
    logoLink.appendChild(logo);
    const copyright = document.createElement("a");
    copyright.className = "mapy-copyright";
    copyright.href = "https://api.mapy.com/copyright";
    copyright.target = "_blank";
    copyright.rel = "noopener noreferrer";
    copyright.textContent = "Seznam.cz a.s. a další";
    mapPanel.append(logoLink, copyright);
    const renderedMap = mapInstance;
    setTimeout(() => renderedMap.invalidateSize(), 100);
  } catch (error) {
    if (signal.aborted || state.activeMap !== listingId) return;
    mapPanel.innerHTML = "";
    const message = document.createElement("p");
    message.className = "map-status map-error";
    message.setAttribute("role", "status");
    message.textContent = error.message || "Could not load this map. Check the address and try again.";
    mapPanel.appendChild(message);
  }

}

function closeMapView() {
  state.activeMap = null;
  if (mapAbortController) mapAbortController.abort();
  mapAbortController = null;
  if (mapInstance) mapInstance.remove();
  mapInstance = null;
  $("mapDock").hidden = true;
  document.body.classList.remove("map-open");
}
function filteredListings() {
  const normalizeSearch = (value) => value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();
  const search = normalizeSearch(state.search);
  return state.listings.filter((listing) => {
    const matchesSearch = !search ||
      normalizeSearch(listing.name || "").includes(search) ||
      normalizeSearch(listing.location || "").includes(search) ||
      normalizeSearch(listing.notes || "").includes(search);
    const matchesFilter = state.filter === "all" ||
      (state.filter === "favorite" && listing.favorite) ||
      (state.filter === "viewed" && listing.viewed);
    const matchesSize = state.sizes.length === 0 || state.sizes.includes(listing.size);
    const area = Number(listing.area);
    const hasArea = hasDisplayValue(listing.area);
    const matchesMin = !state.areaMin || (hasArea && area >= state.areaMin);
    const matchesMax = !state.areaMax || (hasArea && area <= state.areaMax);
    return matchesSearch && matchesFilter && matchesSize && matchesMin && matchesMax;
  });
}

function applyLanguage(language) {
  const copy = translations[language] || translations.en;
  document.documentElement.lang = language;
  $("languageSelect").value = language;
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const key = element.dataset.i18n;
    if (copy[key]) element.textContent = copy[key];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    const key = element.dataset.i18nPlaceholder;
    if (copy[key]) element.placeholder = copy[key];
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
    const key = element.dataset.i18nAriaLabel;
    if (copy[key]) element.setAttribute("aria-label", copy[key]);
  });
  $("toggleFilters").textContent = $("filterControls").hidden ? copy.showFilters : copy.hideFilters;
  localStorage.setItem(LANGUAGE_KEY, language);
  updateOwnerControls();
  render();
}

function render() {
  const grid = $("apartmentGrid");
  const listings = filteredListings();
  const copy = translations[document.documentElement.lang] || translations.en;
  grid.innerHTML = "";

  listings.forEach((listing) => {
    const fragment = $("cardTemplate").content.cloneNode(true);
    const card = fragment.querySelector(".apartment-card");
    const status = fragment.querySelector(".listing-status");
    const favorite = fragment.querySelector(".favorite-button");
    const viewed = fragment.querySelector(".view-button");
    const mapButton = fragment.querySelector(".map-button");
    const editButton = fragment.querySelector(".edit-button");
    const deleteButton = fragment.querySelector(".delete-button");

    fragment.querySelector(".listing-title").textContent = listing.name || listing.location || copy.unnamedApartment;
    const details = [
      listing.name ? listing.location : "",
      listing.size ? copy[listing.size] || listing.size : "",
      hasDisplayValue(listing.area) ? `${listing.area} m²` : copy.noFloorSize
    ].filter(Boolean);
    fragment.querySelector(".listing-location").textContent = details.join(" · ") || copy.noDetails;
    fragment.querySelector(".listing-price").textContent = hasDisplayValue(listing.price) ? formatRent(listing.price) : copy.priceNotSet;
    fragment.querySelector(".listing-domain").textContent = domainFromUrl(listing.url);
    fragment.querySelector(".listing-domain").hidden = !listing.url;
    const notes = fragment.querySelector(".listing-notes");
    notes.textContent = hasDisplayValue(listing.notes) ? listing.notes : copy.noNotes;
    fragment.querySelector(".open-link").childNodes[0].textContent = `${copy.viewListing} `;
    fragment.querySelector(".open-link").href = listing.url;
    fragment.querySelector(".open-link").hidden = !listing.url;
    mapButton.hidden = !listing.location;
    editButton.textContent = copy.editListing;
    editButton.hidden = !state.isAdmin;
    deleteButton.hidden = !state.isAdmin;
    mapButton.querySelector("[data-i18n]").textContent = copy.map;
    mapButton.setAttribute("aria-label", copy.showMap);

    if (listing.viewed) {
      status.textContent = copy.viewedLabel.toUpperCase();
      status.classList.add("viewed");
      viewed.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg> ' + copy.viewedLabel;
    } else {
      status.textContent = copy.unviewed;
      viewed.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/></svg> ' + copy.markViewed;
    }
    if (listing.favorite) {
      favorite.classList.add("active");
      favorite.setAttribute("aria-label", "Remove from favorites");
    }

    const comments = Array.isArray(listing.comments) ? listing.comments : [];
    fragment.querySelector(".comments-button [data-i18n]").textContent = copy.comments;
    fragment.querySelector(".comment-count").textContent = comments.length;

    favorite.onclick = () => { setPersonalValue(listing, "favorite", !listing.favorite); render(); };
    viewed.onclick = () => { setPersonalValue(listing, "viewed", !listing.viewed); render(); };
    editButton.onclick = () => { if (state.isAdmin) openModal(listing); };
    deleteButton.onclick = async () => {
      if (!state.isAdmin) return;
      if (!confirm("Delete this apartment and its comments?")) return;
      if (state.activeMap === listing.id) {
        closeMapView();
      }
      try {
        const { error } = await state.client.from("apartments").delete().eq("id", listing.id);
        if (error) throw error;
        setStatus("Apartment deleted.");
        await refreshListings();
      } catch (error) {
        setStatus(`Could not delete the apartment: ${error.message}`, true);
      }
    };
    mapButton.onclick = () => {
      state.activeMap = state.activeMap === listing.id ? null : listing.id;
      if (state.activeMap) {
        $("mapDock").hidden = false;
        $("mapDockTitle").textContent = listing.location;
        const mapyUrl = new URL("https://mapy.cz/zakladni");
        mapyUrl.searchParams.set("q", listing.location);
        $("mapyExternalLink").href = mapyUrl.href;
        document.body.classList.add("map-open");
        loadMapForListing(listing, listing.id);
      } else {
        closeMapView();
      }
      render();
    };
    fragment.querySelector(".comments-button").onclick = () => openComments(listing.id);

    grid.appendChild(fragment);
  });

  if (!listings.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.innerHTML = state.listings.length
      ? `<strong>${copy.noMatches}</strong><span>${copy.tryFilter}</span>`
      : `<strong>${copy.noApartments}</strong><span>${copy.addStart}</span>`;
    grid.appendChild(empty);
  }
  $("totalCount").textContent = state.listings.length;
  $("viewedCount").textContent = state.listings.filter((item) => item.viewed).length;
  $("favoriteCount").textContent = state.listings.filter((item) => item.favorite).length;
}

function openModal(listing = null) {
  if (!state.client) {
    setStatus("The shared database is not configured yet.", true);
    return;
  }
  if (listing && !state.isAdmin) return;
  const copy = translations[document.documentElement.lang] || translations.en;
  $("apartmentId").value = listing?.id || "";
  $("listingName").value = listing?.name || "";
  $("listingLocation").value = listing?.location || "";
  $("listingPrice").value = listing?.price ?? "";
  $("listingSize").value = listing?.size || "";
  $("listingArea").value = listing?.area ?? "";
  $("listingUrl").value = listing?.url || "";
  $("listingNotes").value = listing?.notes || "";
  $("apartmentDialogEyebrow").textContent = listing ? copy.editApartment.toUpperCase() : copy.newApartment;
  $("apartmentDialogTitle").textContent = listing ? copy.editApartment : copy.addToShortlist;
  $("apartmentSubmit").textContent = listing ? copy.saveChanges : copy.saveApartment;
  $("apartmentModal").showModal();
  $(listing ? "listingLocation" : "listingName").focus();
}
function closeModal() {
  $("apartmentModal").close();
  $("apartmentForm").reset();
  $("apartmentId").value = "";
}
function openComments(id) {
  state.commentId = id;
  renderComments();
  $("commentsModal").showModal();
  $("commentText").focus();
}
function renderComments() {
  const listing = state.listings.find((item) => item.id === state.commentId);
  const list = $("commentsList");
  list.innerHTML = "";
  if (!listing) return;
  const comments = Array.isArray(listing.comments) ? listing.comments : [];
  if (!comments.length) {
    const copy = translations[document.documentElement.lang] || translations.en;
    const empty = document.createElement("p");
    empty.className = "comment-item";
    empty.textContent = copy.noComments;
    list.appendChild(empty);
    return;
  }
  comments.forEach((comment) => {
    const item = document.createElement("div");
    item.className = "comment-item";
    const time = document.createElement("time");
    time.textContent = new Date(comment.created_at || comment.createdAt).toLocaleString();
    item.append(time, document.createTextNode(comment.text));
    list.appendChild(item);
  });
}

$("openModal").onclick = () => openModal();
$("ownerButton").onclick = async () => {
  if (!state.client) {
    setStatus("The shared database is not configured yet.", true);
    return;
  }
  if (state.isAdmin) {
    try {
      const { error } = await state.client.auth.signOut();
      if (error) throw error;
    } catch (error) {
      setStatus(`Could not sign out: ${error.message}`, true);
    }
    return;
  }
  $("ownerAuthError").hidden = true;
  $("ownerModal").showModal();
  $("ownerEmail").focus();
};
$("closeModal").onclick = closeModal;
$("cancelModal").onclick = closeModal;
$("closeOwnerModal").onclick = () => $("ownerModal").close();
$("closeComments").onclick = () => $("commentsModal").close();
$("closeMap").addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  closeMapView();
});
$("mapResizeHandle").addEventListener("pointerdown", (event) => {
  event.preventDefault();
  const mobile = matchMedia("(max-width: 760px)").matches;
  const handle = event.currentTarget;
  const startX = event.clientX;
  const startY = event.clientY;
  const startWidth = $("mapDock").getBoundingClientRect().width;
  const startHeight = $("mapDock").getBoundingClientRect().height;
  handle.setPointerCapture(event.pointerId);

  const resize = (moveEvent) => {
    if (mobile) {
      const height = Math.max(220, Math.min(innerHeight * 0.86, startHeight + startY - moveEvent.clientY));
      document.documentElement.style.setProperty("--map-height", `${height}px`);
    } else {
      const width = Math.max(280, Math.min(innerWidth * 0.68, startWidth + startX - moveEvent.clientX));
      document.documentElement.style.setProperty("--map-width", `${width}px`);
    }
    mapInstance?.invalidateSize({ pan: false });
  };
  const finish = () => {
    handle.removeEventListener("pointermove", resize);
    handle.removeEventListener("pointerup", finish);
    handle.removeEventListener("pointercancel", finish);
    const currentSize = $("mapDock").getBoundingClientRect();
    localStorage.setItem(mobile ? "apartment-links-map-height" : "apartment-links-map-width", String(mobile ? currentSize.height : currentSize.width));
  };

  handle.addEventListener("pointermove", resize);
  handle.addEventListener("pointerup", finish, { once: true });
  handle.addEventListener("pointercancel", finish, { once: true });
});
$("searchInput").oninput = (event) => { state.search = event.target.value; render(); };
document.querySelectorAll('input[name="sizeFilter"]').forEach((checkbox) => {
  checkbox.onchange = () => {
    state.sizes = [...document.querySelectorAll('input[name="sizeFilter"]:checked')].map((input) => input.value);
    render();
  };
});
$("clearSizeFilter").onclick = () => {
  document.querySelectorAll('input[name="sizeFilter"]').forEach((checkbox) => { checkbox.checked = false; });
  state.sizes = [];
  render();
};
$("areaMin").oninput = (event) => { state.areaMin = event.target.value ? Number(event.target.value) : null; render(); };
$("areaMax").oninput = (event) => { state.areaMax = event.target.value ? Number(event.target.value) : null; render(); };
$("languageSelect").onchange = (event) => applyLanguage(event.target.value);
$("toggleFilters").onclick = () => {
  const isHidden = !$("filterControls").hidden;
  $("filterControls").hidden = isHidden;
  $("toggleFilters").setAttribute("aria-expanded", String(!isHidden));
  const copy = translations[document.documentElement.lang] || translations.en;
  $("toggleFilters").textContent = isHidden ? copy.showFilters : copy.hideFilters;
};

document.querySelectorAll(".filter").forEach((button) => {
  button.onclick = () => {
    document.querySelectorAll(".filter").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    state.filter = button.dataset.filter;
    render();
  };
});

$("ownerAuthForm").onsubmit = async (event) => {
  event.preventDefault();
  $("ownerAuthError").hidden = true;
  rememberAdminLogin = $("rememberLogin").checked;
  localStorage.setItem(REMEMBER_LOGIN_KEY, String(rememberAdminLogin));
  try {
    const { error } = await state.client.auth.signInWithPassword({
      email: $("ownerEmail").value.trim(),
      password: $("ownerPassword").value
    });
    if (error) throw error;
    $("ownerPassword").value = "";
    $("ownerModal").close();
  } catch (error) {
    $("ownerAuthError").textContent = error.message || "Sign-in failed.";
    $("ownerAuthError").hidden = false;
  }
};

$("apartmentForm").onsubmit = async (event) => {
  event.preventDefault();
  const id = $("apartmentId").value;
  const existing = state.listings.find((item) => item.id === id);
  if (existing && !state.isAdmin) return;
  let url;
  try {
    url = normalizeListingUrl($("listingUrl").value);
  } catch (error) {
    setStatus(error.message, true);
    return;
  }
  const listing = {
    name: $("listingName").value.trim(),
    location: $("listingLocation").value.trim() || null,
    price: $("listingPrice").value.trim() ? Number($("listingPrice").value) : null,
    size: $("listingSize").value || null,
    area: $("listingArea").value.trim() ? Number($("listingArea").value) : null,
    url,
    notes: $("listingNotes").value.trim()
  };
  const hasAnyField = Boolean(
    listing.name || listing.location || listing.price !== null ||
    listing.size || listing.area !== null || listing.url || listing.notes
  );
  if (!hasAnyField) {
    const copy = translations[document.documentElement.lang] || translations.en;
    setStatus(copy.atLeastOneField, true);
    return;
  }
  try {
    const result = existing
      ? await state.client.from("apartments").update(listing).eq("id", id)
      : await state.client.from("apartments").insert(listing);
    if (result.error) throw result.error;
    if (existing && state.activeMap === id) closeMapView();
    closeModal();
    setStatus(existing ? "Apartment updated." : "Apartment submitted and shared.");
    await refreshListings();
  } catch (error) {
    setStatus(`Could not save the apartment: ${error.message}`, true);
  }
};

$("commentsForm").onsubmit = async (event) => {
  event.preventDefault();
  const listing = state.listings.find((item) => item.id === state.commentId);
  if (!listing) return;
  const text = $("commentText").value.trim();
  if (!text || text.length > 1000) return;
  try {
    const { error } = await state.client.from("comments").insert({
      apartment_id: listing.id,
      text
    });
    if (error) throw error;
    $("commentText").value = "";
    await refreshListings();
    renderComments();
  } catch (error) {
    setStatus(`Could not post the comment: ${error.message}`, true);
  }
};

$("importLegacyButton").onclick = async () => {
  if (!state.isAdmin) return;
  const progress = getImportProgress();
  let apartmentCount = 0;
  let commentCount = 0;
  $("importLegacyButton").disabled = true;
  setStatus("Importing apartments saved in this browser…");
  try {
    for (let index = 0; index < state.legacyListings.length; index += 1) {
      const legacy = state.legacyListings[index];
      const oldId = String(legacy.id || `legacy-${index}`);
      let apartmentId = progress.mapping[oldId];
      if (!apartmentId) {
        const { data, error } = await state.client.from("apartments").insert({
          name: legacy.name || "",
          location: String(legacy.location || "").trim(),
          price: Number(legacy.price),
          size: legacy.size || "atypical",
          area: Number(legacy.area),
          url: String(legacy.url || "").trim(),
          notes: legacy.notes || ""
        }).select("id").single();
        if (error) throw error;
        apartmentId = data.id;
        progress.mapping[oldId] = apartmentId;
        saveImportProgress(progress);
      }

      const oldComments = Array.isArray(legacy.comments) ? legacy.comments : [];
      for (let commentIndex = 0; commentIndex < oldComments.length; commentIndex += 1) {
        const marker = `${oldId}:${commentIndex}`;
        if (progress.comments[marker]) continue;
        const { error } = await state.client.from("comments").insert({
          apartment_id: apartmentId,
          text: String(oldComments[commentIndex].text || "").trim()
        });
        if (error) throw error;
        progress.comments[marker] = true;
        saveImportProgress(progress);
        commentCount += 1;
      }
      if (legacy.favorite || legacy.viewed) {
        state.personal[apartmentId] = {
          favorite: Boolean(legacy.favorite),
          viewed: Boolean(legacy.viewed)
        };
        savePersonalState();
      }
      apartmentCount += 1;
    }
    progress.done = true;
    saveImportProgress(progress);
    await refreshListings();
    setStatus(`Imported ${apartmentCount} apartments and ${commentCount} comments from this browser.`);
    updateOwnerControls();
  } catch (error) {
    setStatus(`Import stopped. Completed apartment entries are saved and can be resumed: ${error.message}`, true);
  } finally {
    $("importLegacyButton").disabled = false;
    updateOwnerControls();
  }
};

$("apartmentModal").addEventListener("click", (event) => { if (event.target === $("apartmentModal")) closeModal(); });
$("commentsModal").addEventListener("click", (event) => { if (event.target === $("commentsModal")) $("commentsModal").close(); });

async function initializeSharedApp() {
  const config = window.APARTMENT_DB_CONFIG;
  if (!config?.url || config.url.startsWith("YOUR_") ||
      !config.anonKey || config.anonKey.startsWith("YOUR_") ||
      !window.supabase?.createClient) {
    setStatus("Configure the Supabase project URL and anon key in config.js to enable the shared apartment list.", true);
    $("openModal").disabled = true;
    return;
  }

  try {
    $("rememberLogin").checked = rememberAdminLogin;
    state.client = window.supabase.createClient(config.url, config.anonKey, {
      auth: { storage: authSessionStorage, persistSession: true, autoRefreshToken: true }
    });
    const { data, error } = await state.client.auth.getSession();
    if (error) throw error;
    await syncAdminStatus(data.session);
    state.client.auth.onAuthStateChange((_event, session) => {
      void syncAdminStatus(session);
    });
    setStatus("Loading shared apartments…");
    subscribeToApartmentChanges();
    await refreshListings();
    setStatus("");
  } catch (error) {
    setStatus(`Could not connect to the shared database: ${error.message}`, true);
  }
}

const initialLanguage = localStorage.getItem(LANGUAGE_KEY) || "en";
applyLanguage(initialLanguage);
initializeSharedApp();
