<div align="center">

# Pickleball

**The pickleball minigame for your FiveM server.** Put real pickleball courts anywhere on your map. Players walk up,
press **E** and play: against NPCs, with friends, or in a **tournament** with a bracket. The server is the referee and
runs the ball, so every rally is decided the same way for everyone. The big moments replay in **slow motion** for the
whole court, and every character gets a skill rating from **2.00 to 8.00**.

### [Open the interactive guide (score caller, calculators, settings builder)](https://rklgaming.github.io/rklpickleball/)

[Features](https://rklgaming.github.io/rklpickleball/#features) ·
[How to play](https://rklgaming.github.io/rklpickleball/#play) ·
[Score caller](https://rklgaming.github.io/rklpickleball/#caller) ·
[Practice](https://rklgaming.github.io/rklpickleball/#practice) ·
[Tournaments](https://rklgaming.github.io/rklpickleball/#tournaments) ·
[Ranking](https://rklgaming.github.io/rklpickleball/#ranking) ·
[Admin](https://rklgaming.github.io/rklpickleball/#admin) ·
[Install](https://rklgaming.github.io/rklpickleball/#install) ·
[Settings builder](https://rklgaming.github.io/rklpickleball/#settings) ·
[Help](https://rklgaming.github.io/rklpickleball/#help)

<img src="docs/img/hero.webp" alt="A court with its net, scoreboard and paddle stand" width="620"><br>
<img src="docs/img/paddle_lime.webp" alt="Lime Classic" height="150">
<img src="docs/img/paddle_blue.webp" alt="Blue Wave" height="150">
<img src="docs/img/paddle_coral.webp" alt="Coral Sunset" height="150">
<img src="docs/img/paddle_violet.webp" alt="Violet Storm" height="150">
<img src="docs/img/paddle_carbon.webp" alt="Carbon Pro" height="150">
<img src="docs/img/paddle_gold.webp" alt="Midnight Gold" height="150">
<img src="docs/img/paddle_nebula.webp" alt="Nebula" height="150">
<img src="docs/img/paddle_wood.webp" alt="Heritage Wood" height="150"><br>
<sub>The script's own 3D models: the court with its scoreboard and paddle stand, and the 8 paddles.</sub>

</div>

---

## Try it in your browser

The guide has a **score caller**: the script's own scoring code, running in the page. Pick who wins each rally and watch
the call (`0 - 0 - 2`), the server and who stands where, in singles or doubles, side-out or rally scoring. It also has a
**prize calculator** for tournaments, a **rating calculator** (what a win or a loss does to your 2.00 - 8.00 rating), an
install checklist that remembers your ticks, and a **settings builder** that writes the config lines for you.

## What you get

| | |
|---|---|
| **Real pickleball** | Official court size, singles or doubles, side-out or rally scoring, games to 11, 15 or 21, best of 1, 3 or 5. |
| **The real rules** | The kitchen (non-volley zone) with momentum, the two-bounce rule, foot faults, wrong receiver, a serve clock, switching ends. |
| **Server referee** | Ball physics with spin, bounce and net cord run on the server, which also checks reach, timing and rate limits: a client cannot hand itself points. |
| **Play feel** | Footwork facing the net (WASD), a power meter while you run; forehand, backhand, volley, dink, lob and smash; **PERFECT**, **GOOD** or **LATE** on every hit. 24 own animations. |
| **Practice** | A ball machine with 6 drills and target zones, or singles / doubles against NPCs on 4 levels (Rookie, Club, Pro, Legend). Friends can take an NPC's place. |
| **Casual matches** | A lobby at the court, empty spots filled with NPCs, money or item rewards. |
| **Tournaments** | 4, 8 or 16 entries, registration timer, entry fee and prize pool, CPU fill, no-show walkovers, matches on every court of a venue at the same time, a best-of-3 final, a champion ceremony. |
| **Ranking** | Elo shown as a 2.00 - 8.00 rating per character, with history, streaks, titles and drill records. |
| **Slow-mo replays** | Match point, game point, an ace, a smash winner or an epic rally replays in slow motion for everyone at the court at the same time. |
| **Broadcast view** | Spectators press E (or `/pickletv`) and watch full screen from 7 cameras, with an automatic director. |
| **Pro shop** | A paddle stand beside every court with 8 paddles on its hooks: players pick the paddle they play with, free or bought once. Per court you choose which designs it sells. |
| **Scoreboards** | A digital scoreboard beside every court with the live score, the call and the tournament. |
| **In-game editor** | `/pickleadmin`: place courts, scoreboards, the stand, the coach and up to 16 NPCs with a ghost preview. No restart. |
| **Any framework** | ESX, QBCore, Qbox or standalone, found by itself. No SQL. |

<p align="center">
  <img src="docs/img/ui_menu.webp" alt="The court menu" width="440">
  <img src="docs/img/ui_hud.webp" alt="A match" width="440"><br>
  <sub>Left: press E at a court. Right: a match, with the score call, the power meter and the shot quality.</sub>
</p>
<p align="center">
  <img src="docs/img/ui_tourney.webp" alt="A tournament" width="440">
  <img src="docs/img/ui_scene.webp" alt="A slow-motion replay" width="440"><br>
  <sub>Left: a tournament bracket. Right: a slow-motion replay of the match point.</sub>
</p>

## Controls

| Key | |
|---|---|
| `LMB` | Drive; a volley before the bounce, a smash when the ball is high. Hold and let go to serve. |
| `RMB` | Soft: dink, drop shot, reset |
| `SHIFT` + `LMB` | Lob |
| `W` `A` `S` `D` | Footwork, facing the net |
| `V` | Court camera |
| `H` | Show / hide the controls |
| `BACKSPACE` | Hold 2 s to forfeit a match; tap to leave a practice |

The landing target follows your camera: look where you want the ball to go. Hold a shot key and your player swings when
the ball reaches you; the longer you hold (up to 0.9 s), the more power.

## Install

1. Install [ox_lib](https://github.com/overextended/ox_lib). Optional: ESX Legacy, QBCore or Qbox, ox_target, ox_inventory.
2. Put `rklpickleball` in your resources (keep the folder name).
3. In server.cfg, after ox_lib and your framework:
   ```
   ensure rklpickleball
   ```
4. Admins: the framework groups in `config/server.lua` (`admin`, `superadmin`, `god`) work on ESX, QBCore and Qbox.
   Otherwise, or as well, let the members of `group.admin` in:
   ```
   add_ace group.admin group.admin allow
   ```
5. Restart the whole server (the models are streamed by the resource).
6. Visit the example court at Fort Zancudo, or make your own with `/pickleadmin`.

When you update, never overwrite `rklpickleball/data/`: it holds your courts, measured ground, ranking and owned paddles.

## Commands

| Command | Who | What |
|---|---|---|
| `/pickleadmin` | admin | The court editor: courts, scoreboard, paddle stand, coach, NPCs, tournaments (`F6` = back to the editor after walking) |
| `/pickleballcourts` | admin | Lists the courts in the console |
| `/pickleranking` | everyone | The ranking and your profile |
| `/pickletv` | everyone | Watch the nearest live match, or stop watching |
| `/pickleleave` | everyone | Leave the lobby or forfeit the match |
| `/picklestats` | everyone | F8: what your client has built right now |
| `/pickleui` | everyone | Closes every pickleball window if something gets stuck |

## Settings

Everything players see is in `config/shared.lua`: courts, rules, controls, NPC levels, drills, tournaments, ranking,
slow-mo, cameras, the pro shop (paddles and prices), UI colours and every text. `config/server.lua` holds the admins,
the rewards and the hooks (`CanJoin`, `OnMatchFinished`, `OnTournamentFinished`). The guide's
[settings builder](https://rklgaming.github.io/rklpickleball/#settings) writes the lines to paste at the end of both.

| Default | |
|---|---|
| Games to 11, win by 2, best of 1 | `Config.Rules` (side-out scoring, 10 s serve clock, every rule on) |
| Casual win $750, loss $150 | `ServerConfig.MatchRewards` (both teams need a human player, at least 6 rallies) |
| Tournament $10,000 / $5,000 / $2,000, $500 for playing | `ServerConfig.TournamentRewards`; the entry fee pool is split 60 / 30 / 10 % on top |
| New players at 3.50 | `Config.Ranking` (Elo ÷ 300) |
| All 8 paddles free | `Config.PaddleShop.paddles[].price` |

**Open files:** the script is protected by Cfx asset escrow, but `config/shared.lua`, `config/server.lua` and
`server/bridge.lua` (frameworks, admins, money) stay open and editable.

## Requirements

- A FiveM server
- [ox_lib](https://github.com/overextended/ox_lib)
- Optional: ESX Legacy, QBCore or Qbox; ox_target (the E key works without it); ox_inventory (item rewards)
- No SQL

## Support

Discord: https://discord.gg/sBFhxRBJvX (open a ticket with the line from F8 or the server console).

---

<sub>Pickleball is made by RKL Gaming. This repository holds the guide only; the script itself is sold on Tebex.</sub>
