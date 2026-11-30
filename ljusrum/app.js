const app = document.querySelector("#app");

const content = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  date: "",
  sessionId: null,
  bookingNumber: "",
  time: "Kl. 10:00-15:00"
};

let step = 1;
let sessions = [];
let sessionsError = "";
let demoSessions = null;

function header() {
  const isLanding = step === 1;
  return `
    <header class="browser-header${isLanding ? " landing-header" : ""}">
      <a class="brand" href="#" onclick="goTo(1); return false;">LJUSRUM<br>studio</a>
      ${isLanding ? `
      <div class="site-navigation" id="site-navigation" role="group" aria-label="Menyalternativ">
        <span class="site-nav-label">Om oss</span>
        <span class="site-nav-label">Workshop</span>
        <span class="site-nav-label">Kontakt</span>
      </div>
      <div class="header-actions">
        <button class="header-icon search-toggle" type="button" aria-label="Öppna sök" aria-controls="site-search" aria-expanded="false" onclick="toggleSearch(this)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>
        </button>
        <span class="header-icon" role="img" aria-label="Logga in">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/></svg>
        </span>
      </div>
      <form class="site-search" id="site-search" role="search" onsubmit="searchSite(event)" hidden>
        <div class="site-search-field">
          <input id="site-search-input" name="query" type="search" placeholder="Sök på sidan" aria-label="Sök på sidan">
          <button type="submit">Sök</button>
        </div>
        <p class="search-status" id="search-status" aria-live="polite"></p>
        <div class="search-results" id="search-results"></div>
      </form>
      <button class="menu-button" type="button" aria-label="Öppna meny" aria-controls="site-navigation" aria-expanded="false" onclick="toggleNavigation(this)">
        <img src="assets/menu.svg" alt="">
      </button>
      ` : `
      <button class="menu-button" type="button" aria-label="Till startsidan" onclick="goTo(1)">
        <img src="assets/menu.svg" alt="">
      </button>
      `}
    </header>
  `;
}

function toggleNavigation(button) {
  const header = button.closest(".browser-header");
  const isOpen = button.getAttribute("aria-expanded") === "true";
  closeSearch();
  button.setAttribute("aria-expanded", String(!isOpen));
  button.setAttribute("aria-label", isOpen ? "Öppna meny" : "Stäng meny");
  header.classList.toggle("menu-open", !isOpen);
}

function toggleSearch(button) {
  const form = document.getElementById("site-search");
  const isOpen = button.getAttribute("aria-expanded") === "true";
  if (isOpen) {
    closeSearch();
    form.reset();
    document.getElementById("search-status").textContent = "";
    document.getElementById("search-results").replaceChildren();
    return;
  }

  button.setAttribute("aria-expanded", "true");
  button.setAttribute("aria-label", "Stäng sök");
  form.hidden = false;
  document.getElementById("site-search-input").focus();
}

function closeSearch() {
  const button = document.querySelector(".search-toggle");
  const form = document.getElementById("site-search");
  if (!button || !form) return;
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-label", "Öppna sök");
  form.hidden = true;
}

function normalizeSearchText(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("sv-SE");
}

function searchSite(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const input = form.elements.query;
  const query = normalizeSearchText(input.value.trim());
  const status = document.getElementById("search-status");
  const results = document.getElementById("search-results");
  results.replaceChildren();

  if (!query) {
    status.textContent = "Skriv ett sökord.";
    return;
  }

  const matches = [...document.querySelectorAll("[data-search-section]")].filter((section) =>
    normalizeSearchText(section.textContent).includes(query)
  );

  status.textContent = matches.length
    ? `${matches.length} ${matches.length === 1 ? "träff" : "träffar"}`
    : `Inga träffar för "${input.value.trim()}".`;

  matches.forEach((section) => {
    const link = document.createElement("a");
    const heading = section.querySelector("h1, h2, h3");
    link.href = `#${section.id}`;
    link.textContent = heading ? heading.textContent.trim() : "Startsidan";
    link.addEventListener("click", closeSearch);
    results.append(link);
  });
}

function backButton() {
  return `<button class="back-button" type="button" aria-label="Tillbaka" onclick="goBack()">‹</button>`;
}

function progressIndicator(currentStep) {
  const steps = ["Datum", "Uppgifter", "Granska", "Bekräftelse"];
  return `
    <nav class="booking-progress" aria-label="Bokningssteg">
      <ol>
        ${steps.map((label, index) => {
          const number = index + 1;
          const state = number < currentStep ? "is-complete" : number === currentStep ? "is-current" : "is-upcoming";
          const current = number === currentStep ? ' aria-current="step"' : "";
          return `<li class="booking-progress-step ${state}"${current}><span class="step-number">${number < currentStep ? "✓" : number}</span><span class="step-label">${label}</span></li>`;
        }).join("")}
      </ol>
    </nav>
  `;
}

function primaryButton(label, target, type = "button", disabled = false) {
  const action = type === "submit" ? "" : ` onclick="goTo(${target})"`;
  const disabledAttribute = disabled ? " disabled" : "";
  return `<button class="primary-button" type="${type}"${action}${disabledAttribute}>${label}</button>`;
}

function footer() {
  return `
    <footer class="site-footer">
      <div class="footer-inner">
        <div class="footer-brand">
          <a class="brand footer-logo" href="#app" aria-label="LJUSRUM studio, till sidans början">LJUSRUM<br>studio</a>
          <p>Fotoworkshops på Södermalm, Stockholm.</p>
        </div>
        <div class="footer-about" id="about" data-search-section>
          <h2>Om oss</h2>
          <div class="footer-social">
            <h3>Följ oss på sociala medier</h3>
            <div class="social-icons" aria-label="Facebook, Instagram och YouTube">
              <span class="social-icon" role="img" aria-label="Facebook">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.2 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.6V3.9c-.3 0-1.2-.1-2.3-.1-2.4 0-4 1.5-4 4.2V10H8.5v3h2.6v8z" fill="currentColor"/></svg>
              </span>
              <span class="social-icon" role="img" aria-label="Instagram">
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.8" r=".8" fill="currentColor" stroke="none"/></svg>
              </span>
              <span class="social-icon" role="img" aria-label="YouTube">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 7.6a2.5 2.5 0 0 0-1.8-1.8C17.6 5.4 12 5.4 12 5.4s-5.6 0-7.2.4A2.5 2.5 0 0 0 3 7.6a26 26 0 0 0-.4 4.4 26 26 0 0 0 .4 4.4 2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.2.4 7.2.4s5.6 0 7.2-.4a2.5 2.5 0 0 0 1.8-1.8 26 26 0 0 0 .4-4.4 26 26 0 0 0-.4-4.4Z"/><path d="m10 15.5 5-3.5-5-3.5z" fill="currentColor" stroke="none"/></svg>
              </span>
            </div>
          </div>
        </div>
        <div class="footer-contact" id="contact" data-search-section>
          <h2>Kontakt</h2>
          <a href="mailto:info@ljusrum.se">info@ljusrum.se</a>
          <a href="tel:+4689543223">+46 8 954 32 23</a>
          <span>Södermalm, Stockholm</span>
        </div>
      </div>
      <div class="footer-bottom"><span>© 2026 LJUSRUM studio</span><a href="#app">Till sidans början ↑</a></div>
    </footer>
  `;
}

function render() {
  const screens = {
    1: `
      <section class="screen hero-screen">
        ${header()}
        <section class="hero-feature" id="home" data-search-section aria-labelledby="home-title">
          <div class="hero-message">
            <div class="level"><img src="assets/level.svg" alt=""> Nybörjarnivå</div>
            <span class="editorial-kicker">FOTOGRAFI · SÖDERMALM · NOVEMBER</span>
            <h1 id="home-title">Ta kontroll över din kamera!</h1>
            <p class="hero-lede">En kreativ fotoworkshop för nybörjare där du får utforska kameran, ljuset och ditt eget bildseende – både i studio och ute på Södermalms gator.</p>
            <button class="primary-button hero-book" type="button" onclick="goTo(2)">Boka plats</button>
            <a class="primary-button hero-discover" href="#workshop-intro">Upptäck workshopen <span aria-hidden="true">↓</span></a>
          </div>
          <div class="hero-photo">
            <img src="assets/photographer-winter.jpg" alt="Fotograf i varm ytterrock med kamera vid ett räcke utomhus">
            <span class="photo-caption">FOTOGRAFI UTOMHUS</span>
          </div>
        </section>
        <section class="welcome-section editorial-section" id="workshop-intro" data-search-section aria-labelledby="welcome-title">
          <div class="section-index">01 <span>VÄLKOMMEN</span></div>
          <div class="welcome-content">
            <h2 class="editorial-title" id="welcome-title">Välkommen till workshopen!</h2>
            <p>Oavsett om du aldrig har fotograferat tidigare eller vill få en bättre förståelse för din kamera – kommer du att få en inspirerande och lärorik upplevelse i en kreativ miljö.</p>
            <p class="hand-note">Lär dig se världen<br>genom kameran.</p>
          </div>
          <div class="photo-collage" aria-label="Bilder från studio, Stockholm och porträttfotografering">
            <figure class="collage-frame collage-studio">
              <img src="assets/studio-lighting.jpg" alt="Studioblixt och softbox i en fotostudio">
            </figure>
            <figure class="collage-frame collage-city">
              <img src="assets/stockholm-waterfront.jpg" alt="Stockholms stadshus och båtar i skymning">
            </figure>
            <figure class="collage-frame collage-portrait">
              <img src="assets/studio-portrait.jpg" alt="Porträtt med dramatisk studioljussättning">
            </figure>
          </div>
        </section>
        <section class="learning-section" id="learning" data-search-section aria-labelledby="learning-title">
          <div class="learning-heading">
            <span class="section-index">02 <span>UTFORSKA</span></span>
            <h2 class="editorial-title" id="learning-title">Lär dig fotografera</h2>
          </div>
          <div class="learning-topics">
            <article class="learning-topic">
              <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 10h6l2-3h8l2 3h6v15H4z"/><circle cx="16" cy="17" r="5"/></svg>
              <h3>Kamera &amp; inställningar</h3>
              <p>Förstå din kamera och få kontroll över bilden.</p>
            </article>
            <article class="learning-topic">
              <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="6"/><path d="M16 2v5M16 25v5M2 16h5M25 16h5M6 6l4 4M22 22l4 4M26 6l-4 4M10 22l-4 4"/></svg>
              <h3>Ljus &amp; komposition</h3>
              <p>Lär dig hur ljus och komposition skapar stämning.</p>
            </article>
            <article class="learning-topic">
              <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="12" cy="10" r="4"/><circle cx="23" cy="12" r="3"/><path d="M4 26v-3a8 8 0 0 1 16 0v3zM20 20a6 6 0 0 1 8 5v1h-5"/></svg>
              <h3>Porträtt &amp; människor</h3>
              <p>Fånga äkta ögonblick och uttryck.</p>
            </article>
            <article class="learning-topic">
              <svg viewBox="0 0 32 32" aria-hidden="true"><path d="m3 25 9-12 5 6 4-5 8 11zM8 25h20"/></svg>
              <h3>Stad &amp; natur</h3>
              <p>Utforska Södermalms unika miljöer.</p>
            </article>
          </div>
        </section>
        <div class="experience-grid">
          <section class="experience-card studio-card" id="studio" data-search-section aria-labelledby="studio-title">
            <img src="assets/studio-portrait.jpg" alt="" class="experience-photo">
            <div class="experience-copy">
              <span class="section-index">03 <span>I STUDION</span></span>
              <h2 class="editorial-title" id="studio-title">I studion</h2>
              <p>Testa porträttfotografering och ljussättning i en inspirerande miljö.</p>
              <a href="#workshop-info">Läs mer <span aria-hidden="true">→</span></a>
            </div>
          </section>
          <section class="experience-card street-card" id="outdoors" data-search-section aria-labelledby="street-title">
            <img src="assets/sodermalm-winter.jpg" alt="" class="experience-photo">
            <div class="experience-copy">
              <span class="section-index">04 <span>UTOMHUS</span></span>
              <h2 class="editorial-title" id="street-title">Utomhus på Södermalm</h2>
              <p>Fånga stadens atmosfär, människor och detaljer.</p>
              <a href="#practical-info">Läs mer <span aria-hidden="true">→</span></a>
            </div>
          </section>
        </div>
        <section class="workshop-details" id="workshop-info" data-search-section aria-labelledby="workshop-info-title">
          <div class="workshop-details-copy">
              <span class="details-eyebrow">Inför workshopen</span>
              <h2 class="section-title" id="workshop-info-title">Viktig info</h2>
              <p>Ta med:</p>
            <ul class="packing-list">
              <li>Egen kamera som går att ställa in bländare,<br>slutartid och ISO</li>
              <li>Laddat batteri</li>
              <li>Minneskort</li>
              <li>Klädsel efter väder!</li>
            </ul>
          </div>
        </section>
        <div class="closing-grid">
        <section class="what-included" id="what-included" data-search-section aria-labelledby="what-included-title">
          <div class="what-included-inner">
            <div class="what-included-copy">
              <div>
                <span class="details-eyebrow">05 / WORKSHOPEN</span>
                <h2 class="section-title" id="what-included-title">Detta ingår</h2>
              </div>
              <div class="what-included-content">
                <ul class="included-list">
                  <li>Inspiration, teori och praktiska övningar</li>
                  <li>Fotografering i studio och utomhus</li>
                  <li>Personlig handledning</li>
                  <li>Fika</li>
                </ul>
                <div class="not-included">
                  <h3>Ingår inte</h3>
                  <ul>
                    <li>Lunch</li>
                    <li>Fotograferingskamera</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section class="practical-info" id="practical-info" data-search-section aria-labelledby="practical-title">
          <div class="practical-heading">
            <span class="details-eyebrow">06 / PLANERA DITT BESÖK</span>
            <h2 class="editorial-title" id="practical-title">Praktisk information</h2>
          </div>
          <div class="practical-grid">
            <div class="practical-item">
              <svg class="practical-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 9h18"/></svg>
              <div class="practical-item-copy"><span>Datum</span><strong>14, 21 eller 28 november 2026</strong></div>
            </div>
            <div class="practical-item">
              <svg class="practical-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>
              <div class="practical-item-copy"><span>Plats</span><strong>Södermalm, Stockholm<br>(och utomhus)</strong></div>
            </div>
            <div class="practical-item">
              <svg class="practical-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
              <div class="practical-item-copy"><span>Tid</span><strong>Kl. 10:00-15:00</strong></div>
            </div>
            <div class="practical-item">
              <svg class="practical-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m20 13-7 7L3 10V4h6Z"/><circle cx="7.5" cy="7.5" r="1"/></svg>
              <div class="practical-item-copy"><span>Pris</span><strong>1 200 kr inkl. moms</strong></div>
            </div>
          </div>
        </section>
        <section class="booking-cta" id="booking" data-search-section aria-labelledby="booking-title">
          <div class="booking-photo">
            <img src="assets/boka-stockholm.png" alt="Stockholm i kvällssol">
          </div>
          <div class="booking-cta-copy">
            <span class="details-eyebrow">07 / DIN PLATS VÄNTAR</span>
            <h2 class="editorial-title" id="booking-title">Boka din plats</h2>
            <p>Välkommen till en kreativ fotoworkshop på Södermalm.</p>
            <button class="primary-button hero-book" type="button" onclick="goTo(2)">Boka plats</button>
          </div>
        </section>
        </div>
      </section>
    `,
    2: `
      <section class="screen date-screen">
        ${header()}
        ${progressIndicator(1)}
        ${backButton()}
        <div class="intro">
          <h1 class="page-title">Välj ett datum</h1>
          <p>Max 10 deltagare per tillfälle.<br>1 200 kr ink. moms per person</p>
        </div>
        <div class="date-list" role="radiogroup" aria-label="Välj ett datum">
          ${sessionsError ? `<p role="alert">${sessionsError}</p>` : sessions.map(dateCard).join("")}
        </div>
        ${primaryButton("Fortsätt & boka", 3, "button", !content.date)}
      </section>
    `,
    3: `
      <section class="screen form-screen">
        ${header()}
        ${progressIndicator(2)}
        ${backButton()}
        <div class="booking-summary">
          <span class="label">Din valda datum:</span>
          <strong class="title">Ta kontroll över din kamera</strong>
          <div class="details"><span>${content.date}</span><span>${content.time}</span><span>Plats: Södermalm, Stockholm</span></div>
          <div class="summary-price"><span>Pris per person</span><strong class="price">1 200 kr</strong></div>
        </div>
        <form class="form-section" onsubmit="submitDetails(event)">
          <div>
            <h1 class="page-title">Fyll in dina uppgifter</h1>
            <p class="required-note">* Obligatoriskt fält</p>
          </div>
          <div class="form-grid">
            ${textField("Förnamn", "firstName", content.firstName)}
            ${textField("Efternamn", "lastName", content.lastName)}
            ${textField("E-postadress", "email", content.email, "email")}
            ${textField("Telefonnummer", "phone", content.phone, "tel")}
          </div>
          ${primaryButton("Granska bokningen", 4, "submit", true)}
        </form>
      </section>
    `,
    4: `
      <section class="screen review-screen">
        ${header()}
        ${progressIndicator(3)}
        ${backButton()}
        <h1 class="page-title">Granska din bokning</h1>
        <div class="review-card">
          <div class="review-row">
            <div class="review-head"><strong>Fotoworkshop</strong><button class="edit-link" type="button" onclick="goTo(2)">Ändra</button></div>
            <p>Ta kontroll över din kamera</p>
            <ul>
              <li>${content.date}</li>
              <li>${content.time}</li>
              <li>Plats: Södermalm, Stockholm</li>
            </ul>
          </div>
          <div class="review-divider"></div>
          <div class="review-row">
            <div class="review-head"><strong>Dina uppgifter</strong><button class="edit-link" type="button" onclick="goTo(3)">Ändra</button></div>
            <p><strong>${content.firstName} ${content.lastName}</strong></p>
            <p>${content.email}</p>
            <p>${content.phone}</p>
          </div>
          <div class="review-divider"></div>
          <div class="review-row">
            <strong>Totalt</strong>
            <div class="total">
              <span>En person</span>
              <div class="total-detail"><strong>1 200 kr</strong><span>*Betalning sker på plats</span></div>
            </div>
          </div>
        </div>
        <div class="info-card">
          <h2>Viktig info</h2>
          <p>Ta med:</p>
          <ul class="packing-list">
            <li>Egen kamera som går att ställa in bländare,<br>slutartid och ISO</li>
            <li>Laddat batteri</li>
            <li>Minneskort</li>
            <li>Klädsel efter väder!</li>
          </ul>
        </div>
        <button class="primary-button" type="button" onclick="confirmBooking(this)">Bekräfta bokning</button>
      </section>
    `,
    5: `
      <section class="screen confirmation-screen">
        ${header()}
        ${progressIndicator(4)}
        <div class="confirmation-center">
          <div class="confirmation">
            <div class="confirmation-mark" aria-label="Bekräftad">✓</div>
            <h1>Din bokning är bekräftad!</h1>
            <p>Tack för att du bokat din plats på vår fotoworkshop.<br>Vi ser fram emot att ha dig med!</p>
          </div>
          <div class="confirmation-card">
            <div class="confirmation-card-copy">
              <h2>Fotoworkshop - Nybörjare</h2>
              <ul>
                <li>${content.date}</li>
                <li>${content.time}</li>
                <li>Bokningsnummer: ${content.bookingNumber}</li>
                <li>Plats: Södermalm, Stockholm</li>
              </ul>
            </div>
          </div>
          <div class="prepare">
            <h2>Inför workshopen</h2>
            <p>Ta med:</p>
            <ul class="packing-list">
              <li>Egen kamera som går att ställa in bländare,<br>slutartid och ISO</li>
              <li>Laddat batteri</li>
              <li>Minneskort</li>
              <li>Klädsel efter väder!</li>
            </ul>
          </div>
        </div>
        ${primaryButton("Tillbaka till startsidan", 1)}
      </section>
    `
  };

  const screen = screens[step];
  const closingSection = screen.lastIndexOf("</section>");
  if (closingSection < 0) throw new Error(`Screen ${step} is missing its closing section`);
  app.innerHTML = screen.slice(0, closingSection) + footer() + screen.slice(closingSection);
  app.querySelectorAll(".text-field").forEach(input => {
    input.addEventListener("input", event => {
      content[event.target.name] = event.target.value;
      const form = event.target.form;
      if (form && form.classList.contains("form-section")) updateDetailsSubmitState(form);
    });
    input.addEventListener("focus", event => {
      event.target.select();
    });
    const detailsForm = app.querySelector(".form-section");
    if (detailsForm) updateDetailsSubmitState(detailsForm);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function dateCard(session) {
  const selected = content.sessionId === session.id;
  const full = session.available === 0;
  const availability = full ? "Fullbokat" : session.available == null ? "" : `${session.available} lediga`;
  return `
    <button class="date-card${selected ? " selected" : ""}" type="button" role="radio" aria-checked="${selected}"${full ? " disabled" : ""} onclick="selectDate(this, ${session.id})">
      <span class="radio" aria-hidden="true"></span>
      <span class="date-main"><strong>${session.label}</strong><span>${session.time}</span></span>
      <span class="availability">${availability}</span>
    </button>
  `;
}

function textField(label, name, value, type = "text") {
  const autocomplete = {
    firstName: "given-name",
    lastName: "family-name",
    email: "email",
    phone: "tel"
  }[name];
  const inputMode = name === "phone" ? ' inputmode="tel"' : name === "email" ? ' inputmode="email"' : "";
  const required = "*";
  return `
    <div class="field">
      <label for="${name}">${label} ${required}</label>
      <input class="text-field" id="${name}" name="${name}" type="${type}" value="${value}" autocomplete="${autocomplete}" required${inputMode}>
    </div>
  `;
}

function submitDetails(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const formData = new FormData(form);
  content.firstName = formData.get("firstName").trim();
  content.lastName = formData.get("lastName").trim();
  content.email = formData.get("email").trim();
  content.phone = formData.get("phone").trim();
  goTo(4);
}

function updateDetailsSubmitState(form) {
  const fields = [...form.querySelectorAll(".text-field")];
  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = !fields.every(field => field.value.trim() && field.checkValidity());
}

function goTo(target) {
  step = target;
  render();
}

function goBack() {
  if (step > 1) step -= 1;
  render();
}

function selectDate(button, sessionId) {
  document.querySelectorAll(".date-card").forEach(card => {
    card.classList.remove("selected");
    card.setAttribute("aria-checked", "false");
  });
  button.classList.add("selected");
  button.setAttribute("aria-checked", "true");
  const session = sessions.find(item => item.id === sessionId);
  content.sessionId = session.id;
  content.date = session.label;
  content.time = session.time;
  const continueButton = document.querySelector(".date-screen .primary-button");
  if (continueButton) continueButton.disabled = false;
}

async function confirmBooking(button) {
  button.disabled = true;
  if (demoSessions) {
    const session = demoSessions.find(item => item.id === content.sessionId);
    session.booked += 1;
    session.available -= 1;
    content.bookingNumber = `LJ-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    await loadSessions();
    goTo(5);
    return;
  }
  try {
    const response = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: content.sessionId,
        firstName: content.firstName,
        lastName: content.lastName,
        email: content.email,
        phone: content.phone
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Bokningen kunde inte genomföras.");
    content.bookingNumber = data.number;
    await loadSessions();
    goTo(5);
  } catch (error) {
    button.disabled = false;
    alert(error.message);
  }
}

async function loadSessions() {
  try {
    const response = await fetch("/api/sessions");
    if (!response.ok) throw new Error();
    const formatter = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "long", year: "numeric" });
    sessions = (await response.json()).map(session => ({
      ...session,
      label: formatter.format(new Date(`${session.date}T12:00:00`)),
      time: `Kl. ${session.startTime}-${session.endTime}`
    }));
    sessionsError = "";
  } catch {
    // No backend (static hosting): fall back to demo dates.
    if (!demoSessions) {
      demoSessions = [[1, "2026-11-14", 3], [2, "2026-11-21", 2], [3, "2026-11-28", 2]].map(([id, date, booked]) => ({
        id, date, startTime: "10:00", endTime: "15:00", capacity: 10, booked, available: 10 - booked
      }));
    }
    const formatter = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "long", year: "numeric" });
    sessions = demoSessions.map(session => ({
      ...session,
      label: formatter.format(new Date(`${session.date}T12:00:00`)),
      time: `Kl. ${session.startTime}-${session.endTime}`
    }));
    sessionsError = "";
  }
}

loadSessions().then(render);
