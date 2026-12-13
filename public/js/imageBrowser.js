/**
 * Functions for generating the imageBrowser HTML components
 * branched from htmlHelper
 * @namespace imageBrowser
 */
const imageBrowser = (function() {

    function _emptyImageBrowser() {
        return $(`
            <div class="col-12 text-center">
                <p class="m-4">No images were found on the server.</p>
            </div>
        `);
    }

    async function _imageBrowserEntry(image) {
        const z=image.zLevels[Math.floor(image.zLevels.length / 2)];
        const name=image.base+'/'+image.name+'_z'+z+'.dzi';

        console.log('Image:',name);
        const thumbnails = await dziUtils.getDziOverviewAndDetail(name);
        
        let entry;
        if (thumbnails && thumbnails.overview && thumbnails.detail) {
            entry = $(`
            <div class="col-3 d-flex">
                <div class="card w-100">
                    <img src="${thumbnails.overview}" class="card-img-top position-absolute"
                    style="height: 130px; object-fit: cover;">
                    <img src="${thumbnails.detail}" class="card-img-top fade hide"
                    style="z-index: 9000; pointer-events: none; height: 130px; object-fit: cover;">
                    <div class="card-body text-center" style="padding:0;" >
                        <a class="card-link stretched-link" href="?image=${image.name}">
                            ${image.name}
                        </a>
                    </div>
                </div>
            </div>
            `);
            const anchor = entry.find("a");
            const detail = entry.find("img:eq(1)");
            anchor.click(event => {
                event.preventDefault();
                entry.closest(".modal").modal("hide");
                tmapp.openImageAndCollab(image.name);
            });
            anchor.hover(
                () => detail.addClass("show").removeClass("hide"),
                () => detail.addClass("hide").removeClass("show")
            );
        }
        else {
            entry = $(`
            <div class="col-3 d-flex">
                <div class="card w-100">
                    <img src="data:," alt="&nbsp;Broken image path" class="card-img-top position-absolute m-1 m-xl-4">
                    <div class="card-body text-center" style="padding:0;padding-top:130px;" >
                        <a class="card-link stretched-link" href="?image=${image.name}">
                            ${image.name}
                        </a>
                    </div>
                </div>
            </div>
            `);
        }
        return entry;
    }

    async function _imageBrowserRow(images) {
        const row = $(`
            <div class="row mb-4">
            </div>
        `);
        const entries = await Promise.all(
            images.map(image => _imageBrowserEntry(image))
        );
        entries.forEach(entry => row.append(entry));
        return row;
    }

/////////////////////////////////////////////////////////////////////////////

    /**
     * Fill a jquery selection with an image browser.
     * @param {Object} container The selection that should contain the
     * images.
     * @param {Array<Object>} images The images that should be browsable.
     */
    async function buildImageBrowser(container, images) {
        if (images.length > 0) {
            let rowNumber = 0;
            while (rowNumber * 4 < images.length) {
                const start = rowNumber * 4;
                const end = start + 4;
                const rowContent = images.slice(start, end);
                const row = await _imageBrowserRow(rowContent);
                container.append(row);
                rowNumber++;
            }
        }
        else {
            const message = _emptyImageBrowser();
            container.append(message);
        }
    }

    return {
        buildImageBrowser
    };
})();

