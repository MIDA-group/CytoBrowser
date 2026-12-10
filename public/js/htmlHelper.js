/**
 * Functions for generating different HTML components needed in other
 * parts of the code, to avoid making a mess elsewhere.
 * @namespace htmlHelper
 */
const htmlHelper = (function() {

    function _scaleRGB(color, scale) {
        return '#' + color.replace(/^#/, '').replace(/../g, color =>
          ('0' + Math.min(255, Math.max(0, Math.round(parseInt(color, 16) * scale))).toString(16)).substr(-2));
    }

    /**
     * @param {*} viewer 
     * @param {array} zLevels 
     * Doc: https://seiyria.com/bootstrap-slider/
     */
    function buildFocusSlider(viewer,zLevels) {
        if (zLevels.length<2) return; //Nothing to focus
        const divElem = document.createElement("span");
        viewer.addControl(divElem, {anchor: OpenSeadragon.ControlAnchor.ABSOLUTE});
        
        divElem.parentElement.style.height = "100%"; //Otherwise 0
        divElem.parentElement.style.top = "0px";

        divElem.id="focus_slider_div";
        divElem.style.position = "absolute";
        divElem.style.left = "0px";
        divElem.style.top = "45px";
        divElem.style.height = "100%";
        divElem.style.margin = "7px";

        const slider = `<input class="focus_slider" id="focus_slider_${viewer.id}" data-slider-id="focus_slider_${viewer.id}_internal" type="text" data-slider-orientation="vertical"/>`
        divElem.innerHTML=slider;
         
        $(`#focus_slider_${viewer.id}`).slider({
                reversed:true,
                focus: true,
                min:0,
                max:zLevels.length-1,
                value:tmapp.getFocusIndex(viewer),
                formatter: (val) => zLevels[val]
            })
            .on('change', (data) => {
                tmapp.setFocusIndex(data.value.newValue,viewer);
            });
    
        $(`#focus_slider_${viewer.id}_internal`)
            .addClass("focus_slider_internal")
            .css("height","max(100px,18%)")
            .attr("data-hover-focus", ".slider-handle");
    }

    function updateFocusSlider(viewer,val0) {
        const obj=$(`#focus_slider_${viewer.id}`);
        if (!obj) return;
        obj.slider('setValue', val0);
        viewer.setControlsEnabled(); //Show controls, similar as for panning using keyboard
    }


    /**
     * @param {*} viewer 
     * Doc: https://seiyria.com/bootstrap-slider/
     */
    function buildZoomSlider(viewer,zLevels) {
        const divElem = document.createElement("span");
        viewer.addControl(divElem, {anchor: OpenSeadragon.ControlAnchor.ABSOLUTE});
     
        divElem.parentElement.style.height = "100%"; //Otherwise 0
        divElem.parentElement.style.position = "absolute";
        divElem.parentElement.style.top = "0px";
        divElem.parentElement.style.right = "0px";

        divElem.id="zoom_slider_div";
        divElem.style.position = "absolute";
        divElem.style.left = "";
        divElem.style.right = "0px";
        divElem.style.top = "10px";
        divElem.style.height = "100%";
        divElem.style.margin = "7px";

        const slider = `<input class="zoom_slider" id="zoom_slider_${viewer.id}" data-slider-id="zoom_slider_${viewer.id}_internal" type="text" data-slider-orientation="vertical"/>`
        divElem.innerHTML=slider;
        
        function fmt(x) {
            return Number(x.toPrecision(2)).toString();
        }
        // Slider values are log2(zoom)
        const minZoom = viewer.viewport.getMinZoom()
        const maxZoom = viewer.viewport.getMaxZoom();
        const values = []; //[1,10,100,...]
        for (let v = 1; v <= maxZoom; v *= 10) values.push(v);
        
        $(`#zoom_slider_${viewer.id}`).slider({
                tooltip_position: 'left',
                step:0.01,
                reversed:true,
                focus: true,

                ticks: values.map(Math.log2),
                ticks_labels: values.map(v => `${v}x`).reverse(),
                ticks_snap_bounds: 0.5,

                min:Math.log2(minZoom),
                max:Math.log2(maxZoom),
                value:Math.log2(viewer.viewport.getZoom(true)),
                formatter: function(value) {
                    return fmt(Math.pow(2,value)) + 'x'; // + '('+value+')';
                }
            })
            .on('change', (data) => {
                tmapp.moveTo({zoom:Math.pow(2,data.value.newValue)});
                //console.log({zoom:Math.pow(2,data.value.newValue)});
            });
    
        $(`#zoom_slider_${viewer.id}_internal`)
            .addClass("zoom_slider_internal")
            .css({
                height: 'max(150px,27%)',
                position: 'absolute',
                right: '0'
            })
            .attr("data-hover-focus", ".slider-handle");


        $('.slider-tick-label-container').css('height', '100%');            
        $('.slider-tick-label').css('position', 'absolute');            
        $('.slider-tick').each(function(i) {
            // const top = $(this).css('top'); No, this is recomputed to pixels
            const top = this.style.top;   // e.g. "37.5%"
            $('.slider-tick-label').eq(i).css('top', top);
        });
    }

    function updateZoomSlider(viewer,val0) {
        const obj=$(`#zoom_slider_${viewer.id}`);
        if (!obj) return;
        obj.slider('setValue', Math.log2(val0));
        obj.slider('showTooltip');
        setTimeout(() => {
            obj.slider('hideTooltip');
        }, 1000);
        viewer.setControlsEnabled(); //Show controls, similar as for panning using keyboard
    }



    function _annotationButtonRow(id, closeFun) {
        const row = $(`
                <div class="row mt-4">
                </div>
            `);
        const delCol = $(`
                <div class="col-6">
                    <a class="card-link" href="javascript:void(0);">
                        <svg class="mr-1" style="fill: currentColor;height: 1.3em;width: 1.3em;vertical-align: text-bottom" viewBox="0 0 23 23">
                            <path d="M 3 9 H 20 V 6 Q 20 5 19 5 H 4 Q 3 5 3 6 z M 4 10 H 19 V 20 Q 19 22 17 22 H 6 Q 4 22 4 20 z M 7 5 V 4.5 Q 7 2 9.5 2 H 13.5 Q 16 2 16 4.5 V 5 H 14 V 4.5 Q 14 4 13.5 4 H 9.5 Q 9 4 9 4.5 V 5 z"></path>
                        </svg>
                        Delete
                    </a>
                </div>
            `);
        const bookmarkCol = $(`
                <div class="col-6">
                    <a class="card-link" href="javascript:void(0);">
                        <svg class="mr-1" style="fill: currentColor;height: 1.3em;width: 1.3em;vertical-align: text-bottom" viewBox="0 0 23 23">
                            <path></path>
                        </svg>
                        Bookmark
                    </a>
                </div>
            `);
        function setBookmarkPath() {
            const annotation = annotationHandler.getAnnotationById(id);
            const isBookmarked = annotation.bookmarked;
            const path = bookmarkCol.find("svg path");
            if (isBookmarked) {
                path.attr("d", "M 6 2 V 21 L 12 15 L 18 21 V 2 z");
            }
            else {
                path.attr("d", "M 6 2 V 21 L 12 15 L 18 21 V 2 z M 8 4 H 16 V 16 L 12 12 L 8 16 z");
            }
        }
        setBookmarkPath();
        delCol.find("a").click(() => {
            closeFun();
            annotationHandler.remove(id);
        });
        bookmarkCol.find("a").click(() => {
            annotationHandler.setBookmarked(id);
            setBookmarkPath();
        });
        row.append(delCol, bookmarkCol);
        return row;
    }

    function _annotationValueRow(label, value) {
        const row = $(`
            <div class="form-group row">
                <label class="col-4 col-form-label">
                    ${label}
                </label>
                <div class="col-8">
                    <input type="text" readonly class="form-control">
                </div>
            </div>
        `);
        row.find("input").attr("value", value);
        return row;
    }

    function _annotationMclassOptions(annotation, updateFun) {
        const container = $(`
            <div class="form-group row">
                <label class="col-4 col-form-label">
                    Class
                </label>
                <div class="col-8">
                    <select class="form-control">
                    </select>
                </div>
            </div>
        `);
        const select = container.find("select");
        classUtils.forEachClass(mclass => {
            const selected = annotation.mclass === mclass.name;
            const option = $(`
                <option ${selected ? "selected='selected'" : ""}>
                </option>
            `);
            option.attr("value", mclass.name);
            option.text(mclass.name);
            select.append(option);
        });
        select.change(() => {
            annotation.mclass = select.val();
            updateFun();
        });
        return container;
    }

    function _annotationFocus(annotation, updateFun) {
        const container = $(`
            <div class="form-group row">
                <label class="col-4 col-form-label">
                    z level
                </label>
                <div class="col-8">
                    <select class="form-control">
                    </select>
                </div>
            </div>
        `);
        const select = container.find("select");
        const zLevels = tmapp.getZLevels(); //of _viewer
        zLevels.forEach(z => {
            const selected = annotation.z === z;
            const option = $(`
                <option ${selected ? "selected='selected'" : ""}>
                </option>
            `);
            option.attr("value", z);
            option.text(z);
            select.append(option);
        });
        select.change(() => {
            annotation.z = Number(select.val());
            updateFun();
        });
        return container;
    }

    function _commentAlt(comment, removeFun) {
        const entry = $(`
            <li class="list-group-item">
                <p class="text-break comment_body" style="white-space: pre-line"></p>
                <div class="small d-flex justify-content-between">
                    <span class="text-muted">
                        Added by <span class="comment_author"></span>
                    </span>
                    <a href="javascript:void(0)">
                        Remove
                    </a>
                </div>
            </li>
        `);
        entry.find(".comment_body").text(comment.content);
        entry.find(".comment_author").text(comment.author);
        const removeBtn = entry.find("a");
        removeBtn.click(() => removeFun(comment.id));
        return entry;
    }

    function _comment(comment, removeFun) {
        const entry = $(`
            <li class="list-group-item">
                <p class="text-break comment_body" style="white-space: pre-line"></p>
                <div class="small d-flex justify-content-between">
                    <span class="text-muted">
                        Added by <span class="comment_author"></span>
                    </span>
                    <a href="javascript:void(0)">
                        Remove
                    </a>
                </div>
            </li>
        `);
        entry.find(".comment_body").text(comment.body);
        entry.find(".comment_author").text(comment.author);
        const removeBtn = entry.find("a");
        removeBtn.click(removeFun);
        return entry;
    }

    function _commentListAlt() {
        const container = $(`
            <div class="card bg-secondary mb-2" style="height: 15vh; overflow-y: auto; resize: vertical;">
                <ul class="list-group list-group-flush position-absolute w-100">
                </ul>
            </div>
        `);
        return container;
    }

    function _addFunctionalityToCommentList(listContainer, removeFun) {
        const list = listContainer.find("ul");
        let stuckToBottom = false;
        const updateComments = (comments => {
            const shouldStickToBottom = stuckToBottom;
            list.empty();
            comments.forEach(comment => {
                const entry = _commentAlt(comment, removeFun);
                list.append(entry);
            });
            if (shouldStickToBottom) {
                listContainer.scrollTop(list.height() - listContainer.height());
            }
        });
        const stickState = (state => {
            const hasHeight = listContainer.height() !== 0 && list.height() !== 0;
            const fitsInContainer = listContainer.height() > list.height();
            const atBottom = list.height() - (listContainer.height() + listContainer.scrollTop()) < 20;
            if (hasHeight && (fitsInContainer || atBottom)) {
                stuckToBottom = true;
            }
            else if (state !== undefined) {
                stuckToBottom = state;
            }
            return stuckToBottom;
        });
        const commentSection = new CommentSection(stickState, updateComments);
        const tryStickingToBottom = () => {
            const distToBottom = list.height() - (listContainer.height() + listContainer.scrollTop());
            stuckToBottom = distToBottom < 20;
            if (stuckToBottom) {
                commentSection.allCommentsInView();
            }
        };
        listContainer.scroll(tryStickingToBottom);
        const heightObserver = new MutationObserver(tryStickingToBottom);
        heightObserver.observe(listContainer.get(0), {
            attributes: true,
            attributeFilter: ["style"]
        });
        return commentSection;
    }

    function _commentList(commentable, updateFun) {
        if (!commentable.comments)
            commentable.comments = [];
        const comments = commentable.comments;

        const container = $(`
            <div class="card bg-secondary mb-2" style="height: 15vh; overflow-y: auto;">
                <ul class="list-group list-group-flush">
                </ul>
            </div>
        `);
        container.appendComment = comment => {
            const entry = _comment(comment, event => {
                event.preventDefault();
                const index = comments.indexOf(comment);
                comments.splice(index, 1);
                entry.closest("[tabindex]").focus();
                entry.remove();
                updateFun();
            });
            list.append(entry);
            updateFun();
        };
        const list = container.find("ul");
        comments.forEach(container.appendComment);
        return container;
    }

    function _commentInputAlt(inputFun) {
        const container = $(`
            <div class="input-group">
                <textarea name="comment" class="form-control" rows="1" style="resize: vertical;"></textarea>
                <div class="input-group-append">
                    <button type="button" class="btn btn-primary">Add comment</button>
                </div>
            </div>
        `);
        const submitButton = container.find("button");
        submitButton.click(() => {
            const textarea = container.find("textarea");
            const body = textarea.val();
            if (body.length > 0) {
                    textarea.val("");
                    inputFun(body);
                }
            });
        container.keypress(e => e.stopPropagation());
        container.keyup(e => e.stopPropagation());
        container.keydown(e => {
            e.stopPropagation();
            if ((e.code === "Enter" || e.code === "NumpadEnter") && !e.shiftKey) {
                e.preventDefault();
                submitButton.click();
            }
            else if (e.code === "Escape") {
                $("#main_content").focus();
            }
        });
        return container;
    }

    function _commentInput(inputFun) {
        const container = $(`
            <div class="input-group">
                <textarea class="form-control" rows="1" style="resize: none;"></textarea>
                <div class="input-group-append">
                    <button type="button" class="btn btn-primary">Add comment</button>
                </div>
            </div>
        `);
	    const submitButton = container.find("button");
        submitButton.click(() => {
            const textarea = container.find("textarea");
            const body = textarea.val();
            textarea.val("");
            inputFun(body);
        });
        container.keypress(e => e.stopPropagation());
        container.keyup(e => e.stopPropagation());
        container.keydown(e => {
            e.stopPropagation();
            if ((e.code === "Enter" || e.code === "NumpadEnter") && !e.shiftKey) {
                e.preventDefault();
		        submitButton.click();
            }
            else if (e.code === "Escape") {
                container.parent().parent().focus();
            }
        });
        return container;
    }

    function _classSelectionButton(mclass, active) {
        const active_color=_scaleRGB(mclass.color,0.5);

        //To set 'style="background-color: ${mclass.color};"' works here, but se we cannot use
        //pseudo-selectors (e.g. hover) in inline style, we do all colors below with CSS

        //Note: Super strange bug in Chrome when using "&#8209;" for non-breaking hyphen (making zoom out non-centered)
        const button = $(`
            <label id="class_${mclass.name}" class="btn btn-dark px-0 px-md-1 px-lg-2" title="${mclass.description}">
                <input type="radio" name="class_options" autocomplete="off"><span class='no-break'>${mclass.name}</span></input>
                <span class="badge badge-light mt-1 d-block" id="class_counter_${mclass.name}">0</span>
            </label>
        `);
        if (active) { //pre-selected class
            button.addClass("active");
        }
        button.click(() => {
            annotationTool.setMclass(mclass.name);
        });

        //Since we cannot set pseudo-selectors inline, we have to create CSS
        cssHelper.createCSSSelector(`#class_${mclass.name}`,`background-color: ${mclass.color};`);
        cssHelper.createCSSSelector(`#class_${mclass.name}:hover`,`background-color: ${active_color};`);
        cssHelper.createCSSSelector(`#class_${mclass.name}:active`,`background-color: ${active_color};`); //while pressed
        //Keep the select-box-shadow permanently (offset-x,offset-y,blur,width,color)
        cssHelper.createCSSSelector(`#class_${mclass.name}.active`,`background-color: ${mclass.color};box-shadow: 0 0 0.1rem .25rem rgba(0,0,0,0.5);`); //if enabled
        cssHelper.createCSSSelector(`#class_${mclass.name}:visited`,`background-color: ${active_color};`);
        cssHelper.createCSSSelector(`#class_${mclass.name}:focus`,`background-color: ${active_color};`);

        return button;
    }

    function _collaboratorListEntry(member, local, active, following) {
        const entry = $(`
            <a class="list-group-item list-group-item-action d-flex
            justify-content-between align-items-center" href="javascript:void(0)">
                <span>
                    <span class="badge badge-pill" style="background-color: ${member.color};">
                        &nbsp;
                    </span>
                    &nbsp;&nbsp;&nbsp;
                    <span class="collaborator-list-name"></span>
                </span>
                <span>
                    <input type="checkbox">
                </span>
            </a>
        `);
        entry.find(".collaborator-list-name").text(`${member.name}${local? " (me)" : following ? " (following)" : ""}`);
        const checkbox = entry.find("input");
        if (!active) {
            entry.addClass("disabled");
            checkbox.prop("disabled", true);
        }
        entry.click(event => {
            event.preventDefault();
            entry.closest(".modal").modal("hide");
            tmapp.moveTo(member.position);
        });
        checkbox.prop("checked", member.followed);
        checkbox.click(event => {
            event.stopPropagation();
            if (event.target.checked)
                collabClient.followView(member);
            else
                collabClient.stopFollowing();
        });
        return entry;
    }

/////////////////////////////////////////////////////////////////////////////
    
    function _emptyImageBrowser() {
        return $(`
            <div class="col-12 text-center">
                <p class="m-4">No images were found on the server.</p>
            </div>
        `);
    }

    async function _imageBrowserEntry(image) {
        const z=image.zLevels[Math.floor(image.zLevels.length / 2)];
        const _imageDir = "data/";
        //const _imageDir = "http://cytobrowser.se.linux295.unoeuro-server.com/cervix/data/";
        //const name=window.location.base+'/data/'+image.name+'_z'+z+'.dzi';
        const name=image.name+'_z'+z+'.dzi';

        console.log('Image',name);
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
     * Fill a jquery selection with a comment section.
     * @param {Object} container The selection that should contain the
     * comment section.
     * @param {Object} commentable The object that will store the
     * comments. The comments will be added to an array in the `comments`
     * field of the object, which will be created if no such field
     * already exists.
     * @param {Object} updateFun The function that should be run when
     * pressing the save button in the menu.
     */
    function buildCommentSection(container, commentable, updateFun) {
        const list = _commentList(commentable, updateFun);
        const input = _commentInput(body => {
            const comment = {
                author: userInfo.getName(),
                body: body
            };
            list.appendComment(comment);
            commentable.comments.push(comment);
            updateFun();
        });
        container.append(list, input);
    }

    /**
     * Fill a jquery selection with a comment section.
     * @param {Object} container The selection that should contain the
     * comment section.
     * @param {Function} inputFun The function to which the comment text
     * should be passed when the submit button is pressed.
     * @param {Function} removeFun The function to which the comment id
     * should be passed when the remove button is pressed.
     * @returns {CommentSection} CommentSection object that can be used
     * to interface with the comment section HTML.
     */
    function buildCommentSectionAlt(container, inputFun, removeFun) {
        // TODO: Change the other comment section to use this
        const listContainer = _commentListAlt();
        const commentSection = _addFunctionalityToCommentList(listContainer, removeFun);
        const input = _commentInputAlt(inputFun);
        container.append(listContainer, input);
        return commentSection;
    }

    /**
     * Fill a jquery selection with the nodes for editing an annotation.
     * @param {Object} container The selection that should contain the
     * annotation editing menu.
     * @param {annotationHandler.AnnotationPoint} annotation The annotation
     * that should be editable through the created menu.
     * @param {Function} closeFun A function that can be called to close
     * the annotation menu.
     * @param {Function} saveFun The function that should be run when
     * pressing the save button in the menu.
     */
    function buildAnnotationSettingsMenu(container, annotation, closeFun, saveFun) {
        const updateFun = saveFun;
        const id = _annotationValueRow("Id", annotation.id);
        const author = _annotationValueRow("Created by", annotation.author);
        const classes = _annotationMclassOptions(annotation, updateFun);
        const focus = _annotationFocus(annotation, updateFun);
        const list = _commentList(annotation, updateFun);
        const input = _commentInput(body => {
            const comment = {
                author: userInfo.getName(),
                body: body
            };
            list.appendComment(comment);
            annotation.comments.push(comment);
            updateFun();
        });
        const buttonRow = _annotationButtonRow(annotation.id, closeFun);
        container.append(id, author, classes, focus, list, input, buttonRow);
    }

    /**
     * Fill a jquery selection with the nodes for selecting a class.
     * @param {Object} container The selection that should contain the
     * class selection buttons.
     * @param {number} activeIndex The index of the initially selected
     * class.
     */
    function buildClassSelectionButtons(container, activeIndex) {
        container.html('');
        classUtils.forEachClass((mclass, index) => {
            const active = activeIndex === index;
            const button = _classSelectionButton(mclass, active);
            container.append(button);
        });
    }

    /**
     * Fill a jquery selection with a list of collaborators.
     * @param {Object} container The selection that should contain the
     * collaborators.
     * @param {Object} localMember The collaborator local to the client.
     * @param {Array<Object>} members All members present in the collaboration.
     */
    function buildCollaboratorList(container, localMember, members) {
        members.forEach(member => {
            const isLocal = localMember === member;
            const isActive = !isLocal && member.ready;
            const isFollowing = member.following === localMember.id;
            const entry = _collaboratorListEntry(member, isLocal, isActive, isFollowing);
            container.append(entry);
        });
    }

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
        //buildCommentSection,  //Seemingly not in use 
        buildCommentSectionAlt,
        buildAnnotationSettingsMenu,
        buildClassSelectionButtons,
        buildCollaboratorList,
        buildImageBrowser,

        buildFocusSlider,
        updateFocusSlider,
        buildZoomSlider,
        updateZoomSlider
    };
})();
