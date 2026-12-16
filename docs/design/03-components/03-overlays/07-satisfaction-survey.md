# Satisfaction survey

Module: `@pbgo/ui/platform/satisfaction-survey`

A small question about the platform, in the bottom right corner of the hub: five faces, from not at all to love it, then a field for an optional word and its Send, then a thanks that goes by itself. It is not a window: the page stays usable under it, and the cross or Escape closes it.

It has the surface of a toast (`glass`, `nest-4xl/4`): the faces, the field and the buttons take `rounded-nested`. Each face wears its mood, red to green (`--mood-1` to `--mood-5`): its ink always, a tint under the pointer and a stronger tint with a thin ring once picked; once one is picked, the others fade. Each face has a name, read by a screen reader and shown as a tooltip.

## Room for the card

It is `fixed` and floats over the page and the social panel, under the cookie banner, and takes no room: nothing moves for it. The caller never shows it while the cookie banner is open, so that two cards never ask at once.

The words come from the caller, in the member's language, and so does when it is asked: `PlatformSurvey` of the web app (`docs/analytics.md`, "How members like the platform").

## The question

```specimen
satisfaction-survey-ask
```

## A face picked

The field takes the focus; Enter sends, Shift+Enter goes to the line.

```specimen
satisfaction-survey-comment
```
