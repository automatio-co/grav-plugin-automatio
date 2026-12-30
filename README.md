# Automatio for Grav

Research inside the Grav admin. The plugin adds a "Research" page for the people who may write pages. There the [Automatio](https://automatio.ai) agent can:

- **Research a question**: it searches the web, opens pages and answers with the sources.
- **Write a draft**: an article about your topic in Markdown. One click saves it as an unpublished page.
- **Check a text**: which statements do public sources confirm or contradict?
- **Read a page**: the text of one public page.

![The research page](docs/panel.png)

## Requirements

Grav 2 with its admin (the Admin2 and API plugins) and the PHP extension curl. Tested with Grav 2.2.48 on PHP 8.3 and 8.4. The classic admin of Grav 1.7 is not supported.

## Install

Download the [latest release](https://github.com/automatio-co/grav-plugin-automatio/releases/latest), unpack it into `user/plugins/` and name the folder `automatio`. Once the plugin is in the Grav repository, `bin/gpm install automatio` does the same.

## Set up

1. Make an API key at [automatio.ai/integrations](https://automatio.ai/integrations?tab=api-keys). Switch on agent runs for it and give it a credit limit. New accounts start with 1,000 free credits, without a card.
2. Save it in the settings of the plugin. Grav's admin hides it from then on. You can also set the environment variable `AUTOMATIO_API_KEY`, which is used first.

| Setting | Start value | Meaning |
|---|---|---|
| `enabled` | `true` | Switches the plugin on |
| `api_key` | empty | The Automatio API key |
| `draft_parent` | `/` | The route of the page under which drafts are saved, for example `/blog` |

## Good to know

- The page is for accounts with the permission `api.pages.write`. A person can read only the tasks they started.
- Each use spends credits of the key's owner. Prices are in the [API documentation](https://automatio.ai/api-docs).
- A task takes from ten seconds to several minutes. The browser asks for the result every few seconds, and you can leave the page and come back.
- What you type on the page is sent to automatio.ai, nothing else from your site. See the [privacy policy](https://automatio.ai/privacy).
- An AI writes the answers. Check the sources before you publish. HTML in an answer is saved as text.
- Nothing of the plugin runs for visitors.

MIT licence. Questions: support@automatio.ai
