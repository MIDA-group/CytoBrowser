/**
 * Utility functions for misc DZI manipulations.
 *
 * @namespace dziUtils
 */
const dziUtils = (function() {
    "use strict";

    /**
     * Given dzi-file,
     * @param {string} dziUrl
     * @returns {string,string} overview, detail; URLs for overview and detail images
     */
    async function getDziOverviewAndDetail(dziUrl) {
        const detailLevel = 4; //16x higher resolution of 'detail' than 'overview'
        
        //console.log('Fetching:',dziUrl);
        const xmlText = await fetch(dziUrl)
            .then(r => r.text())
            .catch(err => {
                console.error(err);
                return undefined;
            });
        const xml = new DOMParser().parseFromString(xmlText, "application/xml");

        const imageNode = xml.documentElement;
        const sizeNode = imageNode.getElementsByTagName("Size")[0];

        const tileSize = parseInt(imageNode.getAttribute("TileSize"));
        const format = imageNode.getAttribute("Format");

        const width = parseInt(sizeNode.getAttribute("Width"));
        const height = parseInt(sizeNode.getAttribute("Height"));

        // DeepZoom maximum level
        const maxLevel = Math.ceil( Math.log2(Math.max(width, height)) );
        const lowLevel = Math.min( Math.floor(Math.log2(tileSize)), maxLevel ); //log2(tileSize) should be integer
        const highLevel = Math.min( lowLevel + detailLevel, maxLevel );

        // image.dzi -> image_files
        let base = dziUrl.replace(/\.dzi$/i, "_files");

        // if TileBaseUrl given
        const tileBaseUrl = imageNode.getAttribute("TileBaseUrl");
        if (tileBaseUrl) {
            base = tileBaseUrl.replace(/\/+$/, "") + "/" + base.split("/").pop(); 
        }

        // low-resolution overview tile
        const overview = `${base}/${lowLevel}/0_0.${format}`;

        // center at maxLevel resolution
        const centerX = Math.floor(width / 2);
        const centerY = Math.floor(height / 2);

        // center tile at highLevel resolution
        const tileX = Math.floor(centerX / tileSize) >> (maxLevel - highLevel);
        const tileY = Math.floor(centerY / tileSize) >> (maxLevel - highLevel);

        const detail =
            `${base}/${highLevel}/${tileX}_${tileY}.${format}`;

        return {
            overview,
            detail
        };
    }

    return {
        getDziOverviewAndDetail
    };
})();
