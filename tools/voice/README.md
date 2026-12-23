# The read-back voices

Reads a note, a check-in or a medicine's name aloud on the phone in a natural UK voice. The code and lists the app loads are in `voice/`; this folder holds how they were made. Nothing a person writes leaves the phone.

- `voice/words.js`: words to sounds. A word clearly meant is read as that word ("becuase" as because) and the typing is never changed; a word nobody knows is sounded out; **anything on the NHS medicines list, or beside a dose, is never swapped for another word**. Times, dates and amounts are put into words first. "How to say it" on a medicine is read by `asTyped()`.
- `voice/worker.js`: sounds to speech, with ONNX Runtime and the Piper VCTK voice (speakers p231, Woman, and p273, Man), fetched in parts and kept in IndexedDB (`daybook-voice`). If the voice or engine file changes, raise `v` in `voice/files.json`.
- `voice/uk-*.bin`: the voice, 39 MB; `make/mdl.py` adds the pause controls to Piper's own file. The phone apps leave these out and fetch them from app.mymedicaldaybook.co.uk.
- `make/`: how the lists were made (scratch scripts, run in the order uk, conv, mkd, fr2, lts2, kp; paths need setting), with `medicines.txt` and `own.txt` written by hand.

## Where it comes from
| Source | Licence | Used for |
|---|---|---|
| Britfone, Jose Llarena | MIT | British sounds for the commonest words, and learning how American turns into British |
| CMU Pronouncing Dictionary, Carnegie Mellon University | BSD style | the rest, converted to British |
| NHS dm+d (`data/dmd.json`) | Open Government Licence v3.0 | medicine spellings that are never swapped |
| wordfreq, Robyn Speer | CC BY-SA 4.0 | how common each word is (`common.txt` and `pairs.txt`, shared under the same licence) |
| VCTK Corpus, University of Edinburgh | CC BY 4.0 | the two UK voices |
| Piper (the original, Rhasspy) and ONNX Runtime | MIT | making the speech |

