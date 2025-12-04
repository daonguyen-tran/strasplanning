const fs = require("fs")
const path = require("path")
const https = require("https")
const os = require("os")

const STANDARD_TILES_URL = "https://seafile.unistra.fr/f/64c05256452544f2b880/?dl=1"
const SATELLITE_TILES_URL = "https://seafile.unistra.fr/f/1d0b881a70764e709ddd/?dl=1"

const DOWNLOAD_DIR = "tiles-data"

function formatBytes(bytes) {
    const units = ["B", "KB", "MB", "GB"]
    let i = 0
    while (bytes >= 1024 && i < units.length - 1) {
        bytes /= 1024
        i++
    }
    return `${bytes.toFixed(2)} ${units[i]}`
}

function getWithRedirect(url, callback) {
    https.get(url, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            return getWithRedirect(res.headers.location, callback)
        }
        callback(res)
    })
}

function downloadFile(url, dest, displayName) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest)
        let total = 0
        let downloaded = 0
        let startTime = Date.now()

        getWithRedirect(url, (response) => {
            if (response.statusCode !== 200) {
                file.close()
                fs.unlink(dest, () => reject(new Error(`HTTP ${response.statusCode}`)))
                return
            }

            total = parseInt(response.headers["content-length"] || "0", 10)

            response.on("data", (chunk) => {
                downloaded += chunk.length

                const elapsed = (Date.now() - startTime) / 1000
                const speed = downloaded / elapsed
                const percent = total ? ((downloaded / total) * 100).toFixed(2) : "?"
                const remaining = total ? total - downloaded : 0
                const eta = speed > 0 && remaining ? (remaining / speed) : 0

                process.stdout.write(
                    `\r${displayName} | ${percent}% | ` +
                    `${formatBytes(downloaded)} / ${formatBytes(total)} | ` +
                    `Speed: ${formatBytes(speed)}/s | ` +
                    `ETA: ${eta.toFixed(1)}s | Elapsed: ${elapsed.toFixed(1)}s`
                )
            })

            response.pipe(file)

            file.on("finish", () => {
                file.close(() => {
                    process.stdout.write("\n")
                    resolve()
                })
            })

            file.on("error", (err) => {
                file.close()
                fs.unlink(dest, () => reject(err))
            })
        })
    })
}

async function downloadMapTiles() {
    const userDataPath = path.join(os.homedir(), ".sae5")
    const downloadPath = path.join(userDataPath, DOWNLOAD_DIR)

    if (!fs.existsSync(downloadPath)) {
        fs.mkdirSync(downloadPath, { recursive: true })
    }

    const standardTilesPath = path.join(downloadPath, "standard.mbtiles")
    const satelliteTilesPath = path.join(downloadPath, "satellite.mbtiles")

    console.log("Downloading standard tiles...")
    await downloadFile(STANDARD_TILES_URL, standardTilesPath, "standard.mbtiles")
    console.log("Standard tiles downloaded.")

    if (SATELLITE_TILES_URL) {
        console.log("Downloading satellite tiles...")
        await downloadFile(SATELLITE_TILES_URL, satelliteTilesPath, "satellite.mbtiles")
        console.log("Satellite tiles downloaded.")
    } else {
        console.log("No satellite tiles URL provided, skipping download.")
    }
}

module.exports = { downloadMapTiles }

if (require.main === module) {
    downloadMapTiles()
        .then(() => {
            console.log("All map tiles downloaded successfully.")
            process.exit(0)
        })
        .catch((err) => {
            console.error("Error downloading map tiles:", err)
            process.exit(1)
        })
}
