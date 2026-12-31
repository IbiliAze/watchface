# 0003: Solid grey panels, so only the watch has colour

- Status: accepted
- Date: 2026-12-31

## Why this came up

The first interface was frosted glass panels floating over the watch. They hid parts of the scene, their colour changed with whatever was behind them, and text on them could not be promised to be readable. Someone choosing a face's colours needs neutral surroundings.

## Decision

Panels are docked and solid. The watch has the middle to itself.

- The interface is grey, and one colour, the blue of a heat-blued steel hand, marks what is selected or has focus, and nothing else. The main button is the text colour turned inside out.
- The one exception is Watchface's own mark, which is violet. It is a picture beside the name, and its violet is used nowhere else in the interface.
- Only what really floats casts a shadow: menus, popovers, dialogs and messages.
- Every value is in `packages/tokens`, for dark and light. The client writes them out as CSS variables, and the 3D stage reads its backdrop from the same place.

## What follows

- The contrast of text on every surface is tested from the tokens, in both themes, against WCAG AA.
- A new colour in the interface needs a reason as strong as "this is selected". Status colours (`warn`, `danger`, `ok`) are only for status.

## Considered

- **Keep the glass and make it more opaque.** The panels would still cover the watch.
- **Take the interface's accent from the face being designed.** It would change with every face, and sometimes be unreadable.
