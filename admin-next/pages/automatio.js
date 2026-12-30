// Made by tools/build.mjs. Change tools/page.js or the panel in automatio-co/automatio-php.
const TAG = window.__GRAV_PAGE_TAG || "grav-automatio--page";
const CSS = ".automatio-desk{max-width:860px;font-size:14px;line-height:1.55}\n.automatio-desk__kinds{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}\n.automatio-desk__kind,.automatio-desk__button{display:inline-block;box-sizing:border-box;width:auto;margin:0;padding:7px 14px;border:1px solid #b9bec7;border-radius:6px;background:#fff;color:#1c2330;font:inherit;line-height:1.4;text-decoration:none;text-transform:none;cursor:pointer}\n.automatio-desk__kind:hover,.automatio-desk__button:hover{background:#f1f3f6;color:#1c2330}\n.automatio-desk__kind[aria-pressed=\"true\"]{border-color:#1c2330;background:#1c2330;color:#fff}\n.automatio-desk__button--main,.automatio-desk__button--main:hover{border-color:#1c2330;background:#1c2330;color:#fff}\n.automatio-desk__kind:focus-visible,.automatio-desk__button:focus-visible,.automatio-desk__text:focus-visible{outline:2px solid #3b82f6;outline-offset:2px}\n.automatio-desk__kind:disabled,.automatio-desk__button:disabled{opacity:.55;cursor:default}\n.automatio-desk__text{display:block;box-sizing:border-box;width:100%;max-width:none;height:auto;margin:0 0 10px;padding:9px 11px;border:1px solid #b9bec7;border-radius:6px;background:#fff;color:#1c2330;font:inherit;resize:vertical}\n.automatio-desk__state{min-height:1.5em;margin:12px 0}\n.automatio-desk__state--error{color:#b42318}\n.automatio-desk--busy .automatio-desk__state::before{content:\"\";display:inline-block;width:12px;height:12px;margin-right:8px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;vertical-align:-1px;animation:automatio-desk-turn .9s linear infinite}\n@keyframes automatio-desk-turn{to{transform:rotate(360deg)}}\n@media (prefers-reduced-motion:reduce){.automatio-desk--busy .automatio-desk__state::before{animation-duration:4s}}\n.automatio-desk__answer:not(:empty){margin:0 0 12px;padding:16px 20px;border:1px solid #dfe2e8;border-radius:8px;background:#fff;color:#1c2330;overflow-wrap:anywhere}\n.automatio-desk__answer h1{margin:0 0 .4em;font-size:21px}\n.automatio-desk__answer h2{margin:.9em 0 .4em;font-size:19px}\n.automatio-desk__answer h3{margin:.9em 0 .4em;font-size:16px}\n.automatio-desk__answer h4{margin:.9em 0 .4em;font-size:14px}\n.automatio-desk__answer table{display:block;max-width:100%;overflow-x:auto;border-collapse:collapse}\n.automatio-desk__answer th,.automatio-desk__answer td{padding:5px 9px;border:1px solid #dfe2e8;text-align:left;vertical-align:top}\n.automatio-desk__answer pre{overflow-x:auto}\n.automatio-desk__note{margin:14px 0 0;color:#5b6474;font-size:12.5px}\n.automatio-desk__actions{display:flex;flex-wrap:wrap;gap:8px}\n.automatio-desk__answer :first-child{margin-top:0}\n.automatio-desk__answer p{margin:0 0 .8em}\n.automatio-desk__answer ul{margin:0 0 .8em;padding-left:1.6em;list-style:disc outside}\n.automatio-desk__answer ol{margin:0 0 .8em;padding-left:1.6em;list-style:decimal outside}\n.automatio-desk__answer a{color:#0b57d0;text-decoration:underline}\n";
/*
 * The browser half of the Automatio research panel. It draws a form into every element with
 * data-automatio-desk and talks only to the address in data-url, never to Automatio itself.
 *
 *   data-url      where to post
 *   data-fields   JSON object with fields sent on every call, for example the CSRF token
 *   data-headers  JSON object with headers sent on every call
 *   data-json     "1" sends the fields as JSON and not as a form
 *   data-draft    "1" shows "Save as draft"
 *   data-insert   "1" shows "Insert", which sends the event automatio:insert with { html, markdown, title }
 *   data-labels   JSON object that replaces the texts below
 *
 * A function in the element's property automatioHeaders gives headers that change, for example a
 * token that is renewed while the page is open.
 */
(function () {
  "use strict";

  var TEXTS = {
    research: "Research a question",
    draft: "Write a draft",
    check: "Check a text",
    read: "Read a page",
    researchHint: "What do you want to know? Name everything the agent needs, it does not see your site.",
    draftHint: "What should the article be about, and for whom?",
    checkHint: "Paste the text whose statements should be checked.",
    readHint: "https://example.com/page",
    start: "Start",
    working: "The agent is working. This can take a few minutes. You can leave this page and come back.",
    starting: "Starting",
    reading: "Reading the page",
    lost: "The connection was lost. The task keeps running.",
    again: "Try again",
    copy: "Copy",
    copied: "Copied",
    save: "Save as draft",
    saving: "Saving",
    open: "Open the draft",
    insert: "Insert",
    fresh: "New question",
    credits: "credits spent",
    note: "An AI wrote this. Check the sources before you publish it."
  };
  var KINDS = ["research", "draft", "check", "read"];

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function json(text) {
    try {
      return JSON.parse(text || "{}") || {};
    } catch (e) {
      return {};
    }
  }

  function intent() {
    var bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return Array.prototype.map.call(bytes, function (b) {
      return ("0" + b.toString(16)).slice(-2);
    }).join("");
  }

  function start(root) {
    if (root.automatioDesk) return;
    root.automatioDesk = true;
    var texts = Object.assign({}, TEXTS, json(root.getAttribute("data-labels")));
    var fields = json(root.getAttribute("data-fields"));
    var headers = json(root.getAttribute("data-headers"));
    var url = root.getAttribute("data-url");
    var memory = "automatio-desk:" + url;
    var kind = "research";
    var timer = null;
    var job = null;

    root.classList.add("automatio-desk");
    var tabs = make("div", "automatio-desk__kinds");
    tabs.setAttribute("role", "group");
    var buttons = {};
    KINDS.forEach(function (name) {
      var tab = make("button", "automatio-desk__kind", texts[name]);
      tab.type = "button";
      tab.addEventListener("click", function () {
        choose(name);
        box.focus();
      });
      buttons[name] = tab;
      tabs.appendChild(tab);
    });
    var box = make("textarea", "automatio-desk__text");
    box.rows = 4;
    box.maxLength = 12000;
    var go = make("button", "automatio-desk__button automatio-desk__button--main", texts.start);
    go.type = "button";
    var state = make("p", "automatio-desk__state");
    state.setAttribute("role", "status");
    var answer = make("div", "automatio-desk__answer");
    var actions = make("div", "automatio-desk__actions");
    [tabs, box, go, state, answer, actions].forEach(function (node) {
      root.appendChild(node);
    });

    function choose(name) {
      kind = name;
      KINDS.forEach(function (other) {
        buttons[other].setAttribute("aria-pressed", String(other === name));
      });
      box.placeholder = texts[name + "Hint"];
      box.setAttribute("aria-label", texts[name + "Hint"]);
      box.rows = name === "read" ? 1 : 4;
    }

    function say(text, isError) {
      state.textContent = text || "";
      state.classList.toggle("automatio-desk__state--error", Boolean(isError));
    }

    function busy(on) {
      root.classList.toggle("automatio-desk--busy", on);
      go.disabled = on;
      box.disabled = on;
      KINDS.forEach(function (name) {
        buttons[name].disabled = on;
      });
    }

    function remember(value) {
      try {
        if (value) window.sessionStorage.setItem(memory, JSON.stringify(value));
        else window.sessionStorage.removeItem(memory);
      } catch (e) {
        /* Private windows may refuse storage. The panel works without it. */
      }
    }

    function post(data) {
      var asJson = root.getAttribute("data-json") === "1";
      var all = Object.assign({}, fields, data);
      var fresh = typeof root.automatioHeaders === "function" ? root.automatioHeaders() : {};
      var type = asJson ? { "Content-Type": "application/json" } : {};
      return window
        .fetch(url, {
          method: "POST",
          credentials: "same-origin",
          headers: Object.assign({ Accept: "application/json", "X-Requested-With": "XMLHttpRequest" }, type, headers, fresh),
          body: asJson ? JSON.stringify(all) : new URLSearchParams(all)
        })
        .then(function (response) {
          return response.text().then(function (text) {
            var found = null;
            try {
              found = JSON.parse(text);
            } catch (e) {
              /* Not JSON: a login page or an error page. */
            }
            if (!found || typeof found.ok !== "boolean") {
              return { ok: false, again: response.status >= 500, message: "The site did not answer as expected (code " + response.status + "). Reload the page and try again." };
            }
            return found;
          });
        });
    }

    function action(label, run, main) {
      var button = make("button", "automatio-desk__button" + (main ? " automatio-desk__button--main" : ""), label);
      button.type = "button";
      button.addEventListener("click", function () {
        run(button);
      });
      actions.appendChild(button);
      return button;
    }

    function clear() {
      window.clearTimeout(timer);
      answer.textContent = "";
      actions.textContent = "";
      say("");
    }

    function failed(message, retry) {
      busy(false);
      actions.textContent = "";
      say(message, true);
      if (retry) action(texts.again, retry, true);
    }

    function show(result) {
      busy(false);
      remember(null);
      var spent = result.credits ? Math.ceil(result.credits) + " " + texts.credits : "";
      say(result.message || spent, Boolean(result.message));
      if (!result.html) return;
      if (kind === "read" && result.title) answer.appendChild(make("h2", "", result.title));
      var text = make("div", "automatio-desk__body");
      text.innerHTML = result.html; // Escaped on the server by Automatio\Markdown.
      answer.appendChild(text);
      if (kind !== "read") answer.appendChild(make("p", "automatio-desk__note", texts.note));
      if (kind !== "read" && root.getAttribute("data-draft") === "1") action(texts.save, save, true);
      if (root.getAttribute("data-insert") === "1") {
        action(texts.insert, function () {
          root.dispatchEvent(new CustomEvent("automatio:insert", { bubbles: true, detail: { html: result.html, markdown: result.markdown, title: result.title || "" } }));
        }, true);
      }
      action(texts.copy, function (button) {
        window.navigator.clipboard.writeText(result.markdown || "").then(function () {
          button.textContent = texts.copied;
        });
      });
      action(texts.fresh, function () {
        clear();
        box.value = "";
        box.focus();
      });
    }

    function save(button) {
      button.disabled = true;
      button.textContent = texts.saving;
      post({ "do": "draft", ref: job.ref }).then(
        function (result) {
          if (!result.ok) {
            button.disabled = false;
            button.textContent = texts.save;
            say(result.message, true);
            return;
          }
          say(result.message);
          if (!result.url) {
            button.remove();
            return;
          }
          var link = make("a", "automatio-desk__button automatio-desk__button--main", texts.open);
          link.href = result.url;
          button.replaceWith(link);
        },
        function () {
          button.disabled = false;
          button.textContent = texts.save;
          say(texts.lost, true);
        }
      );
    }

    function look() {
      var seconds = (Date.now() - job.since) / 1000;
      var failures = 0;
      function plan() {
        timer = window.setTimeout(ask, seconds > 120 ? 8000 : 4000);
      }
      function ask() {
        seconds = (Date.now() - job.since) / 1000;
        post({ "do": "look", ref: job.ref }).then(
          function (result) {
            if (result.ok && result.status === "running") {
              failures = 0;
              return plan();
            }
            if (result.ok) return show(result);
            if (result.again && ++failures < 5) return plan();
            if (!result.again) remember(null);
            failed(result.message, result.again ? resume : null);
          },
          function () {
            if (++failures < 5) return plan();
            failed(texts.lost, resume);
          }
        );
      }
      ask();
    }

    function resume() {
      actions.textContent = "";
      busy(true);
      say(texts.working);
      look();
    }

    function send(request) {
      clear();
      busy(true);
      say(kind === "read" ? texts.reading : texts.starting);
      post(request).then(
        function (result) {
          // The same intent again: Automatio answers with the same task and never starts a second one.
          if (!result.ok) return failed(result.message, result.again ? function () { send(request); } : null);
          if (kind === "read") return show(result);
          job = { ref: result.ref, kind: kind, text: request.text, since: Date.now() };
          remember(job);
          resume();
        },
        function () {
          failed(texts.lost, function () { send(request); });
        }
      );
    }

    go.addEventListener("click", function () {
      var text = box.value.trim();
      if (!text) return box.focus();
      send(kind === "read" ? { "do": "read", text: text } : { "do": "ask", kind: kind, text: text, intent: intent() });
    });

    choose(kind);
    var last = null;
    try {
      last = json(window.sessionStorage.getItem(memory));
    } catch (e) {
      /* No storage. */
    }
    if (last && last.ref) {
      job = last;
      choose(KINDS.indexOf(last.kind) < 0 ? "research" : last.kind);
      box.value = last.text || "";
      resume();
    }
  }

  function all() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-automatio-desk]"), start);
  }

  window.AutomatioDesk = { start: start, all: all };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", all);
  else all();
})();

// The page in Grav's admin. tools/build.mjs puts the panel's code and styles in front.
class AutomatioPage extends HTMLElement {
  connectedCallback() {
    if (this.firstChild) return;
    const style = document.createElement("style");
    style.textContent = CSS;
    const intro = document.createElement("p");
    intro.style.margin = "0 0 14px";
    intro.textContent = "The Automatio agent searches the web, opens pages and writes the answer with its sources. Each use spends credits of the saved key.";
    const panel = document.createElement("div");
    panel.setAttribute("data-url", `${window.__GRAV_API_SERVER_URL || ""}${window.__GRAV_API_PREFIX || "/api/v1"}/automatio/desk`);
    panel.setAttribute("data-json", "1");
    panel.setAttribute("data-draft", "1");
    // The admin renews this token while the page is open.
    panel.automatioHeaders = () => (window.__GRAV_API_TOKEN ? { "X-API-Token": window.__GRAV_API_TOKEN } : {});
    // The server answers with the route of the new page; its editor is inside this admin.
    panel.addEventListener("click", (event) => {
      const link = event.target.closest("a[href]");
      if (link && link.closest(".automatio-desk__actions")) {
        event.preventDefault();
        const admin = window.location.pathname.split("/plugin/")[0];
        window.location.assign(`${admin}/pages/edit${link.getAttribute("href")}`);
      }
    });
    this.style.display = "block";
    this.style.padding = "20px";
    this.append(style, intro, panel);
    window.AutomatioDesk.start(panel);
  }
}
if (!customElements.get(TAG)) customElements.define(TAG, AutomatioPage);
