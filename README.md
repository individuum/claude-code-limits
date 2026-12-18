# claude-code-limits

A small mod for Claude Code that puts your plan limits back in view: how much of
the 5-hour window and of the weekly window you have used.

It is an unofficial community plugin, not made or endorsed by Anthropic.

## What it shows

- **Status line:** one short entry such as `5h 34% · 7d 12%`.

  <img src="docs/status-line.png" alt="Status line entry: limits 5h 55% · 7d 16%" width="320">

- **`/limits`:** opens a pane with a bar per limit, the percentage, and when the
  window resets (`Resets at 15:40 (in 4h 16m)`), in your local time.

<img src="docs/pane.png" alt="Limits pane with a bar, percentage and reset time for the 5-hour and the weekly limit" width="361">

Bars turn from green to yellow at 70 % and to red at 90 %.

## Install

At the prompt of a terminal session:

```
/plugin install limits --marketplace individuum/claude-code-limits
```

From a shell:

```
claude plugin install limits --marketplace individuum/claude-code-limits
```

In the desktop app, where `/plugin` does not run: click **+** next to the prompt
box, then **Plugins**, **Add marketplace** with `individuum/claude-code-limits`,
then **Add plugin**.

## Good to know

- **No extra tokens.** The mod reads the figures Claude Code already receives
  with each response. It makes no model request and no network request.
- **Updates with responses.** The percentages change after a response or when a
  window moves a whole point. While the session is idle the last reading stays.
  A new session shows `5h – · 7d –` until its first response brings a reading.
- **Two windows only.** The mod API reports the 5-hour and the 7-day window.
  Per-model weekly limits are not available to it.
- **Subscriptions only.** With an API key, Bedrock, Vertex or a gateway there are
  no plan limits, and the dashes stay.
- **The status line is text.** Claude Code puts the plugin's name in front of the
  entry and shows the entry's own text on hover, so the line stays short and the
  details live in the pane.

Written against Claude Code 2.1.352. Mods are a recent feature; an older
version may not load it.

## Development

The whole mod is `hooks/register.tsx`; `types/index.d.ts` declares the one value
it keeps in session state. Check a change with:

```
claude plugin validate .
```

## License

MIT
