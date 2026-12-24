# Karachi Home Studio

[![Tests](https://github.com/Mustafasaeed850/karachi-home-studio/actions/workflows/tests.yml/badge.svg)](https://github.com/Mustafasaeed850/karachi-home-studio/actions/workflows/tests.yml)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat&logo=python&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat&logo=threedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat&logo=mongodb&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?style=flat&logo=pytorch&logoColor=white)
![MLflow](https://img.shields.io/badge/MLflow-0194E2?style=flat&logo=mlflow&logoColor=white)

Describe a house for a plot in Karachi, and see it in 3D. Walk through its rooms, change anything by tapping it or by writing it in the chat, stand it on your real plot through your phone's camera, and get a rough construction cost. It covers houses and commercial buildings in Gulshan-e-Iqbal, DHA and Malir Cantt.

![A house on a plot of 240 square yards, with its cost](docs/page.jpg)

Everything runs on your own computer. No photo, message or design leaves it.

> The costs are concept estimates and the plans are not structural designs. Read [the limits](#limits) before you rely on a number.

| Walk through the rooms | The same house after sunset |
|:---:|:---:|
| ![The lounge with a marble floor and a glass staircase](docs/inside.jpg) | ![The house at night with its lamps on](docs/evening.jpg) |
| **Change it in English or Roman Urdu** | **See how good the AI is** |
| ![The chat turned the kitchen walls blue](docs/chat.jpg) | ![The results of the photo model](docs/models.jpg) |

## Start it

You need [Node.js](https://nodejs.org) 22.12 or newer and [Python](https://www.python.org) 3.11 or newer. [MongoDB](https://www.mongodb.com/try/download/community) keeps your designs, the chat and your photos. Without it the page still works, but saves nothing.

```powershell
git clone https://github.com/Mustafasaeed850/karachi-home-studio.git
cd karachi-home-studio
python -m venv $HOME/karachi-home-env
& $HOME/karachi-home-env/Scripts/python -m pip install -r api/requirements.txt
& $HOME/karachi-home-env/Scripts/python ml/photo/fetch.py --app
npm start
```

Then open <http://localhost:5180>. The line with `fetch.py` downloads Google's SigLIP model once (186 MB); only photos need it. `npm start` installs and builds what is missing, then starts both services. After changing the page's code, use `npm start -- --build`.

The commands on this page are for Windows PowerShell. On macOS and Linux, the environment's Python is `~/karachi-home-env/bin/python`.

## What it is made of

| Part | What it does here | Where |
|---|---|---|
| **MongoDB** | Keeps your designs with their pictures, the chat, and the photos. What the AI got wrong is kept too, as training data. | `server/models.js` |
| **Express and Node** | The server of the page. Saves and loads, passes work to the Python service, watches the models, opens the door for your phone. | `server/` |
| **React** | The page, with Three.js for the 3D house. All furniture, walls and textures are made in code. There are no downloaded 3D models. | `web/` |
| **Python and FastAPI** | Plans the rooms, checks the building rules, works out the cost, and runs the AI models. | `api/` |
| **AI and machine learning** | Three models trained for this project: one understands messages, one reads photos of houses, one forecasts prices. | `ml/`, `api/models/` |
| **Augmented reality** | The house through your phone's camera, on a table or life size, with its rooms inside. | `web/src/ar.js`, `web/src/Ar.jsx`, `server/phone.js` |
| **MLOps** | Every training run is written down in MLflow. A new version goes live only if it is at least as good as the live one, and the way back is one command. The page shows how the models do in real use. | `ml/ops.py`, `ml/run.py`, `server/watch.js`, `web/src/Models.jsx` |

The page never works out a plan or a cost by itself. It sends the whole house description (the "spec") to the Python service and shows what comes back. [SPEC.md](SPEC.md) describes that object, the building rules and the prices, with their sources.

## Things to try

- **Rest the mouse on a choice.** The house and the cost show it at once. Click to keep it.
- **Hold the compare button** (next to undo) to see how it was before your last change.
- **Move the sun.** It stands where it really does over Karachi, on the longest or the shortest day. After sunset the lights go on.
- **Drag the walls** in the small floor plan under Sizes. A wall stops when a room would get too small.
- **Tap things in 3D**, inside and outside, to open their choices.
- **Write to it**, in English or Roman Urdu: "kitchen ki deewar neeli kar do aur 2 bedrooms add karo".
- **Use a photo** of a house you like. Yours gets the same style, storeys, roof, walls and entrance.

## The three models

The page has the same facts under "How good is the AI?".

### 1. Understanding messages

A small neural network, built and trained from the ground up for this page: 2.2 million numbers, 9 MB, about 3 ms per message on a laptop. It turns a message into requests that the page can carry out, such as `set wall blue kitchen; add bedrooms #1`. `api/grammar.py` holds the whole language, and the model can only write what that grammar allows. It never invents a room, a price or a rule.

It learned from a million made-up messages (`ml/chat/sentences.py`) and from the ones you correct in the chat.

How many test messages each version understood completely:

| Version | 192 messages written for this project | 108 messages that another AI wrote | All 300 | Right, or among its suggestions |
|---|---|---|---|---|
| 1 | 88% | 50% | 74% | 84% |
| 2 | 93% | 60% | 81% | 86% |
| 3 | 93% | 75% | 87% | 93% |
| **4** (live) | **93%** | **81%** | **89%** | **93%** |

The other AI is Qwen 2.5 7B, asked to write as six different people. That makes its column the fairer one: the first column's messages have the same author as the training sentences. They were labelled before any version saw them, and the mistakes were never looked at to improve the training. Still, one AI assistant wrote both the training sentences and the labels, so expect a bit less in real use. When it is unsure, the page asks what you mean and shows its best guesses as buttons. The last column counts those too.

### 2. Reading photos

Google's [SigLIP](https://huggingface.co/google/siglip-base-patch16-224) (Apache-2.0) turns a photo into numbers. Small models on top of them, trained here, answer nine questions. They learned from 274 photos of houses and 248 other photos from Wikimedia Commons, and from 4,400 pictures of our own 3D houses.

On 139 houses it had never seen, **80%** of its answers were right. Always giving the most common answer would be right 54% of the time.

| Question | Right | Question | Right |
|---|---|---|---|
| Style | 80% | Front wall | 89% |
| Storeys | 70% | Wall colour | 77% |
| Roof | 78% | Entrance | 85% |
| Roof covering | 86% | Balcony | 74% |

It noticed 94% of the houses as houses. On the 25 photos from South Asia it was right 77% of the time, but 25 are too few to be sure. An AI assistant labelled the photos by eye, not an architect, and many of them show houses in Europe and the United States. Window styles are left out, because no version did better than the most common answer.

### 3. Forecasting prices

The average of four forecasting methods, on the official monthly indexes for building materials and builders' wages from the Pakistan Bureau of Statistics.

| Months ahead | Off by, on average | "Prices stay the same" is off by |
|---|---|---|
| 6 | 2.9% | 5.0% |
| 12 | 5.9% | 10.6% |
| 24 | 14.1% | 24.6% |

These are averages over 88 past months, and every forecast used only what was known by then. Four things to know: the four methods were chosen out of 16 by looking at these same errors, so the real ones will be somewhat larger. The index is for all cities of Pakistan, not only Karachi. The shaded range is set so that it holds 8 of 10 past results. Set only from the months before each forecast, it would have held about 6 of 10 half a year ahead and only about 4 of 10 a year ahead, so prices can well end up outside it. And since 2023, "no change" alone has been the best single guess for materials.

## How a new model goes live

Training needs a second environment, with Python 3.13. The app itself never uses it.

```powershell
python -m venv $HOME/karachi-train-env
& $HOME/karachi-train-env/Scripts/python -m pip install -r ml/requirements-train.txt
```

Then one command does everything. `python` is the one from that environment:

```powershell
python ml/run.py forecast      # about a minute, once a month when the new prices are out
python ml/run.py photo         # about 10 minutes
python ml/run.py chat          # about 35 minutes
python ml/run.py all
python ml/run.py back chat     # makes the version before live again
```

Each command does the same five things:

1. **Get what is new:** the official prices, the photos, or the messages that you corrected in the chat (from MongoDB).
2. **Check it.** A missing month or a jump of more than 10% stops the price forecast.
3. **Train and test.** Settings, results and files go to MLflow.
4. **Compare.** The new version goes live only if it is at least as good as the live one on the same test, and good enough by itself.
5. **Test the service with it.** If that fails, the version before comes back.

The forecast skips the training when there is no new month. `python ml/forecast/train.py --again` trains anyway.

**Watching them in real use.** "How good is the AI?" shows the last 30 days: how many messages and photos, how often you kept the result, how often it asked back, and how fast it was. When a model is clearly less sure in real use than in its test, the page says that it is time to teach it more.

**Correcting them.** When the chat picks the wrong meaning and you choose another one, that becomes a training message. What you change on a photo is kept too, but the photo model doesn't learn from it yet.

**Looking at every run.** This opens MLflow on <http://localhost:5000>, with the settings, results and files of each one. Choose "Model training" at the top left:

```powershell
& $HOME/karachi-train-env/Scripts/python -m mlflow ui --backend-store-uri "sqlite:///$HOME/karachi-home-data/mlflow/mlflow.db"
```

Training data, photos and MLflow's files are in `~/karachi-home-data`, outside the project.

## Your house through your phone

1. Connect the phone to the same Wi-Fi as the computer.
2. In the page, choose the AR button and then "Show the code for my phone".
3. Scan the code. The phone warns that the connection isn't private, because the computer signs it by itself. Check that the address is your computer's, then choose "Advanced" and "Proceed".
4. On **Android**, open it in Chrome and point the camera at a table or at your plot. The phone needs Google Play Services for AR. On an **iPhone**, the house opens in Quick Look.

What you change on the computer also changes on the phone. If Windows asks about Node.js, allow private networks. If the phone can't reach the computer, connect it by cable and use [port forwarding](https://developer.chrome.com/docs/devtools/remote-debugging/local-server) in Chrome: forward port 5180 and open `http://localhost:5180/?ar` on the phone.

The camera part was tested with Meta's WebXR simulator, and the iPhone file with a checker for its format. It has not been tried on a real phone yet.

## Work on it

Three programs, each in its own terminal, with the page reloading as you type:

```powershell
cd api; & $HOME/karachi-home-env/Scripts/python -m uvicorn main:app --port 8020 --reload
node server/index.js
npm run dev --prefix web        # http://localhost:5190
```

The tests:

```powershell
& $HOME/karachi-home-env/Scripts/python -m pip install -r api/requirements-dev.txt
& $HOME/karachi-home-env/Scripts/python -m pytest api
npm test --prefix server        # needs MongoDB, uses its own database
npm test --prefix web
```

GitHub runs all of them after every push, then starts the whole app and sends it a message (`.github/workflows/tests.yml`).

Two files for the web tests come from the Python side. Make them again after changing the planner or the chat's language:

```powershell
cd api
python sample_designs.py > ../web/src/designs.json
python grammar.py > ../web/src/language.json
```

In Windows PowerShell 5 these must be saved as UTF-8 without a mark at the start, so run them in Git Bash or PowerShell 7.

| Setting | Default | What for |
|---|---|---|
| `MONGO_URL` | `mongodb://127.0.0.1:27017/karachi_home_studio` | The database |
| `API_URL` | `http://127.0.0.1:8020` | Where the server finds the Python service |
| `PORT` | `5180` | The page |
| `HOME_STUDIO_DATA` | `~/karachi-home-data` | SigLIP, training data, MLflow |
| `HOME_STUDIO_PYTHON` | `~/karachi-home-env`, else `python` | The Python that `npm start` uses |

## Limits

- **The cost is a range, not a quote.** Published rates for "standard" houses in Karachi differ from about Rs 4,300 to 12,500 per square foot. Get two or three quotes from contractors.
- **Some choices don't change the cost.** It leaves out land, design fees, approvals, furniture, yards, boundary walls, solar panels and water tanks. Looks inside and outside change only the picture, because we found no Karachi prices for them that we trust. The page says so.
- **The building rules need checking.** Gulshan-e-Iqbal's come from a company's website, not from the authority itself. Malir Cantt's come from its neighbouring cantonments. [SPEC.md](SPEC.md#to-confirm) lists what to confirm.
- **It's for one person on one computer.** There are no accounts, and the server only listens to this computer, and to the phone with the code.

## Data and licences

- Code: [MIT licence](LICENSE).
- Prices: [Pakistan Bureau of Statistics](https://www.pbs.gov.pk/price-statistics/), Monthly Review on Price Indices and the prices in Karachi, up to November 2026.
- Photos: Wikimedia Commons. `ml/photo/photos.csv` lists the author, licence and address of every one (Creative Commons and public domain). The photos themselves are not in the project.
- SigLIP: Google, Apache-2.0, as converted by [Xenova](https://huggingface.co/Xenova/siglip-base-patch16-224).
- Typeface: Archivo, SIL Open Font License.
