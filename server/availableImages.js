/**
 * @module availableImages
 * @desc Used to look for available images in the /data directory. The
 * function programatically looks for any .dzi images with names ending
 * with a z level, in the format "_z(value).dzi", or "_z(value).dzi.url", 
 * for remote data. 
 * It provides a list of all z levels for a given image name. 
 * If a request has been made to the function within a set period of 
 * time, the previous result is cached and returned as it is assumed 
 * to not change often.
 */

// Declare required modules
const fs = require("fs");
const path = require("path");
const fsPromises = fs.promises;

// Directory where the data can be found
let dataDir;

// HttpDirectory where the data can be accessed
const dataOutDir = "data"; // Must match Cytobrowser served directory

// Time when the data was last altered
let lastUpdate = 0;

// Whether or not the data failed to load the last time we tried
let lastUpdateFailed = false;

// Variable to cache the available images
let availableImages = null;

// Constant regular expressions
const nameEx = /.+(?=_z-?\d+\.dzi(?:\.url)?$)/g; // Grab the name part, optional .url at the end
const zEx = /(?<=_z)-?\d+(?=\.dzi(?:\.url)?$)/g; // Grab the z-level part

function getZLevels(dir, image) {
    // Only look at dzi files for the right name
    const nameFilter = RegExp(`^${image.name}_.*\.dzi(?:\.url)?$`);
    const names = dir.filter(name => nameFilter.test(name));

    // Isolate the z levels in the dzi filenames
    const zLevels = names.map(name => name.match(zEx)).flat();
    image.zLevels = zLevels.sort((a, b) => +a - +b);
}

async function getBase(dir, image) {
    // Only look at dzi.url files for the right name
    const nameFilter = RegExp(`^${image.name}_.*\.dzi\.url$`);
    const names = dir.filter(name => nameFilter.test(name));
    const urlFile = names[0]; // Just pick the first one
    if (urlFile) {
        image.base = ( await fsPromises.readFile(path.join(dataDir,urlFile), "utf8") ).trim();
    }
}

function handleDirError(err) {
    lastUpdateFailed = true;
    if (err.code === "ENOENT") {
        console.error(`WARNING -- The specified data directory \`${dataDir}\` does not exist.`);
        availableImages = {images: [], missingDataDir: true};
    }
    else {
        console.error(err.toString());
        availableImages = null;
    }
}

/**
 * Update the cached image information. This function stores information
 * about the existing images in availableImages, which can be retrieved
 * multiple times without having to call this function again.
 */
async function updateImages() {
    return fsPromises.readdir(dataDir)
    .then( (dir) => {
        let names = dir.map(name => name.match(nameEx)).flat();
        names = names.filter(name => name !== null);
        const uniqueNames = [... new Set(names)];

        const images = [];
        uniqueNames.map(name => images.push({base: dataOutDir, name: name}));
        Promise.all(images.map(image => {
            getZLevels(dir, image);
            getBase(dir, image); // Update base from url-file
            return image;
        }))
        availableImages = {images: images};
    })
    .catch( (err) => {
        handleDirError(err);
    });
}

/**
 * Look to see if any data has changed since the last time it was
 * collected. If it has, fetch the new data.
 */
function checkForDataUpdates() {
    fs.stat(dataDir, (err, stats) => {
        if (err) {
            handleDirError(err);
            return;
        }

        const updateTime = stats.ctime.getTime(); //Does not detect changes inside files, or subdirectories
        if (updateTime !== lastUpdate || lastUpdateFailed) {
            console.log('updateImages triggered (last,curr)',lastUpdate,updateTime);

            lastUpdate = updateTime;
            lastUpdateFailed = false;
            updateImages();
        }
    })
}

/**
 * Get the currently available images from the /data directory on the
 * server.
 * @returns {Array} An array of image information, each entry including
 * a base URL, an image name, and an array of z levels
 */
function getAvailableImages() {
    return availableImages;
}

module.exports = function(dir) {
    if (!dir || typeof dir !== "string") {
        throw new Error("A data directory has to be specified.");
    }
    dataDir = dir;
    checkForDataUpdates();
    setInterval(checkForDataUpdates, 10000); // every 10s
    return getAvailableImages;
}
