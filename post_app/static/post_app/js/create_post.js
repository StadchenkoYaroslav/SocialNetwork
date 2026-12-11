document.addEventListener("DOMContentLoaded", () => {

    const postForm = document.querySelector("#createPostBG");
    const createPostButton = document.querySelector("#createPostButton");
    const closePostButton = document.querySelector("#closeCreatePostForm");

    const postPreviewContent = document.querySelector("#postPreviewContent");
    const postContent = document.querySelector("#postContent");
    const createPostForm = document.querySelector("#createPostForm");

    // Открытие модального окна
    createPostButton.addEventListener("click", () => {
        postContent.value = postPreviewContent.value;
        postForm.classList.remove("hidden");
    });

    // Закрытие модального окна
    closePostButton.addEventListener("click", () => {
        postForm.classList.add("hidden");
    });

    postForm.addEventListener("click", (event) => {
        if (event.target === postForm) {
            postForm.classList.add("hidden");
        }
    });

    // Теги
    const tagAddButton = document.getElementById("addTag");
    const newTagContainer = document.getElementById("newTagContainer");
    const acceptTag = document.getElementById("acceptTag");
    const newTagInput = document.getElementById("newTagInput");
    const tagsContainer = document.querySelector(".tags-container");

    // Автоматическое добавление #
newTagInput.addEventListener("input", () => {
    let value = newTagInput.value;

    if (!value.startsWith("#")) {
        newTagInput.value = "#" + value.replace(/^#+/, "");
    }
});

    document.querySelectorAll(".tag-element").forEach((tag) => {
        tag.addEventListener("click", () => {
            tag.classList.toggle("active-tag");

            const checkbox = tag.querySelector("input");
            checkbox.checked = !checkbox.checked;
        });
    });

    tagAddButton.addEventListener("click", () => {
        tagAddButton.classList.add("hidden");
        newTagContainer.classList.remove("hidden");
        newTagInput.focus();
    });

    acceptTag.addEventListener("click", () => {
        const tagName = newTagInput.value.trim().replace(/^#+/, "");

        if (tagName !== "") {
            const newTag = document.createElement("div");
            newTag.classList.add("tag-element", "active-tag");

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.classList.add("hidden");
            checkbox.value = tagName;
            checkbox.name = "new_tags";
            checkbox.checked = true;

            const paragraph = document.createElement("p");
            paragraph.textContent = "#" + tagName;

            newTag.appendChild(checkbox);
            newTag.appendChild(paragraph);

            newTag.addEventListener("click", () => {
                newTag.classList.toggle("active-tag");
                checkbox.checked = !checkbox.checked;
            });

            tagsContainer.insertBefore(newTag, newTagContainer);
            newTagInput.value = "";
        }

        newTagContainer.classList.add("hidden");
        tagAddButton.classList.remove("hidden");
    });

    // Ссылки
    const addLink = document.getElementById("addLink");
    const removeLink = document.getElementById("removeLink");

    addLink.addEventListener("click", () => {
        removeLink.classList.remove("hidden");

        const newLink = document.createElement("input");
        newLink.type = "url";
        newLink.name = "links";
        newLink.placeholder = "Введіть посилання";

        document.querySelector(".links-container")
            .insertBefore(newLink, addLink);
    });

    removeLink.addEventListener("click", () => {
        const links = document.querySelectorAll(".links-container input");

        if (links.length > 1) {
            links[links.length - 1].remove();
        }

        if (document.querySelectorAll(".links-container input").length <= 1) {
            removeLink.classList.add("hidden");
        }
    });

    // Фотографии
    const imageInput = document.getElementById("ImageInput");
    const imagePreviewContainer = document.getElementById("imagePreviewContainer");

    let selectedImages = new DataTransfer();
    let draggedImageIndex = null;

    imageInput.addEventListener("change", () => {
        const newFiles = Array.from(imageInput.files);

        newFiles.forEach((file) => {
            if (!file.type.startsWith("image/")) return;

            const exists = Array.from(selectedImages.files).some((existing) =>
                existing.name === file.name &&
                existing.size === file.size &&
                existing.lastModified === file.lastModified
            );

            if (!exists) {
                selectedImages.items.add(file);
            }
        });

        imageInput.files = selectedImages.files;
        renderImagePreviews();
    });

    // Предпросмотр фотографий
    function renderImagePreviews() {
        imagePreviewContainer.innerHTML = "";

        Array.from(selectedImages.files).forEach((file, index) => {
            const imageWrapper = document.createElement("div");
            imageWrapper.classList.add("image-preview");
            imageWrapper.draggable = true;

            const image = document.createElement("img");
            image.src = URL.createObjectURL(file);
            image.alt = file.name;

            // Кнопка удаления с урной
            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.classList.add("image-delete-button");
            removeButton.setAttribute("aria-label", "Видалити фото");

            const trashIcon = document.createElement("img");
            trashIcon.src = "/static/post_app/img/del.png";
            trashIcon.alt = "";
            trashIcon.classList.add("trash-icon");

            removeButton.appendChild(trashIcon);

            removeButton.addEventListener("click", () => {
                removeImage(index);
            });

            imageWrapper.appendChild(image);
            imageWrapper.appendChild(removeButton);

            // Перетаскивание фотографий
            imageWrapper.addEventListener("dragstart", (event) => {
                draggedImageIndex = index;
                event.dataTransfer.setData("text/plain", String(index));
                imageWrapper.classList.add("dragging");
            });

            imageWrapper.addEventListener("dragend", () => {
                imageWrapper.classList.remove("dragging");
                draggedImageIndex = null;
            });

            imageWrapper.addEventListener("dragover", (event) => {
                event.preventDefault();
            });

            imageWrapper.addEventListener("drop", (event) => {
                event.preventDefault();

                const oldIndex = draggedImageIndex;
                const newIndex = index;

                if (oldIndex === null || oldIndex === newIndex) return;

                const files = Array.from(selectedImages.files);
                [files[oldIndex], files[newIndex]] = [files[newIndex], files[oldIndex]];

                const updatedImages = new DataTransfer();

                files.forEach((file) => {
                    updatedImages.items.add(file);
                });

                selectedImages = updatedImages;
                imageInput.files = selectedImages.files;

                renderImagePreviews();
            });

            imagePreviewContainer.appendChild(imageWrapper);
        });
    }

    // Удаление фотографии
    function removeImage(index) {
        const updatedImages = new DataTransfer();

        Array.from(selectedImages.files).forEach((file, i) => {
            if (i !== index) {
                updatedImages.items.add(file);
            }
        });

        selectedImages = updatedImages;
        imageInput.files = selectedImages.files;

        renderImagePreviews();
    }

    // Отправка публикации
    createPostForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        imageInput.files = selectedImages.files;

        const formData = new FormData(createPostForm);
        const submitButton = document.getElementById("createPostButton1");

        submitButton.disabled = true;

        try {
            const response = await fetch(createPostForm.action, {
                method: "POST",
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                window.location.reload();
            } else {
                console.log(data.errors);
                alert("Не вдалося створити публікацію.");
            }

        } catch (error) {
            console.error("Помилка відправки публікації:", error);
            alert("Помилка під час відправки публікації.");
        } finally {
            submitButton.disabled = false;
        }
    });

});