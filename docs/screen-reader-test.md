# Test the page with a screen reader

This test is for a person, because an automatic test cannot show if a long result is clear by ear. It takes about 20 minutes, and you do not need to write code. The results go in [issue 3](https://github.com/stellar-readback/readback-web/issues/3).

## Prepare

1. Open the page in your browser. On a Mac, use Safari.
2. Start your screen reader.

| Screen reader | Start and stop | Next item | Next heading | Stop the speech |
|---|---|---|---|---|
| VoiceOver on a Mac | `Command + F5` | `Control + Option + Right arrow` | `Control + Option + Command + H` | `Control` |
| NVDA on Windows | Start: `Control + Alt + N`. Stop: `Insert + Q` | `Down arrow` | `H` | `Control` |
| TalkBack on Android | Hold the two volume keys | Swipe right | Swipe up or down to select "Headings", then swipe | Tap with two fingers |

Try to use only your ears. If you can see the screen, look away from it.

## Tasks

For each task, write what you heard and what was not clear.

1. **Read the swap example.** Select the button "Swap tokens". Go to the next heading until you hear the sentence. What does the account pay, and what is the minimum that it receives? Did you hear "Caution" before the values?
2. **Read the example with no explanation.** Select "A call with no explanation". Did you hear that Readback cannot explain it, and that you must not sign if you do not know why?
3. **Change the language.** Change "Language" to "Español" or "Français". Did the voice change to that language? Change it back.
4. **Paste text that is not a transaction.** Write `hello world` in the field, and select "Read it back". Did you hear the problem without a search for it?

## Report

Copy this text into the issue:

```text
Screen reader and version:
Browser and version:
Computer or phone:

Task 1, swap example
- What I heard:
- What was not clear:
- Did I hear "Caution" before the values? yes / no

Task 2, no explanation
- What I heard:
- What was not clear:

Task 3, language
- What I heard:
- What was not clear:

Task 4, text that is not a transaction
- What I heard:
- What was not clear:

Was a part too long, or was it repeated too much?
```
