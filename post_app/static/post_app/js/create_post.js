


const postForm = document.querySelector('#createPostBG');
const createPostButton = document.querySelector('#createPostButton');
const closePostButton = document.querySelector('#closeCreatePostForm');

createPostButton.addEventListener('click', () => {
    postForm.classList.remove('hidden');
});

closePostButton.addEventListener('click', () => {
    postForm.classList.add('hidden');
});

postForm.addEventListener('click', (event) => {
    if (event.target === postForm) {
        postForm.classList.add('hidden');
    }
});




const tagAddButton = document.getElementById("addTag");
const newTagContainer = document.getElementById("newTagContainer");
const tags = document.querySelectorAll(".tag-element");
const acceptTag = document.getElementById("acceptTag");
const newTagInput = document.querySelector("#newTagInput");

tags.forEach((tag) => {
    tag.addEventListener("click", () => {
        tag.classList.toggle("active-tag");

        const checkbox = tag.querySelector("input");
        checkbox.checked = !checkbox.checked;
    });
});

tagAddButton.addEventListener("click", () => {
    tagAddButton.classList.add("hidden");
    newTagContainer.classList.remove("hidden");
});

acceptTag.addEventListener("click", () => {
    const tagName = newTagInput.value.trim();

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
        paragraph.textContent = tagName;

        newTag.appendChild(checkbox);
        newTag.appendChild(paragraph);

        newTag.addEventListener("click", () => {
            newTag.classList.toggle("active-tag");
            checkbox.checked = !checkbox.checked;
        });

        document.querySelector(".tags-container")
            .insertBefore(newTag, newTagContainer);

        newTagInput.value = "";
    }

    newTagContainer.classList.add("hidden");
    tagAddButton.classList.remove("hidden");
});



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
    const links = document.querySelectorAll(
        ".links-container input"
    );

    if (links.length <= 2) {
        removeLink.classList.add("hidden");
    }

    if (links.length > 1) {
        links[links.length - 1].remove();
    }
});




const imageInput = document.getElementById("ImageInput");
const addImageButton = document.getElementById("addImage");
const imagePreviewContainer = document.getElementById(
    "imagePreviewContainer"
);

let selectedImages = new DataTransfer();

// Відкриття вибору файлів
addImageButton.addEventListener("click", () => {
    imageInput.click();
});

// Додавання вибраних фотографій
imageInput.addEventListener("change", () => {
    const newFiles = Array.from(imageInput.files);

    newFiles.forEach((file) => {
        if (file.type.startsWith("image/")) {
            selectedImages.items.add(file);
        }
    });

    imageInput.files = selectedImages.files;

    renderImagePreviews();
});

function renderImagePreviews() {
    imagePreviewContainer.innerHTML = "";

    Array.from(selectedImages.files).forEach((file, index) => {
        const imageWrapper = document.createElement("div");
        imageWrapper.classList.add("image-preview");

        // Разрешаем перетаскивание
        imageWrapper.draggable = true;

        const image = document.createElement("img");
        image.src = URL.createObjectURL(file);
        image.alt = file.name;

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.textContent = "x";

        removeButton.addEventListener("click", () => {
            removeImage(index);
        });

        imageWrapper.appendChild(image);
        imageWrapper.appendChild(removeButton);

        // Начало перетаскивания
        imageWrapper.addEventListener("dragstart", (event) => {
            event.dataTransfer.setData("text/plain", index);
            imageWrapper.classList.add("dragging");
        });

        // Окончание перетаскивания
        imageWrapper.addEventListener("dragend", () => {
            imageWrapper.classList.remove("dragging");
        });

        // Куда перетаскиваем
        imageWrapper.addEventListener("dragover", (event) => {
            event.preventDefault();
        });

        // Меняем порядок
        imageWrapper.addEventListener("drop", (event) => {
            event.preventDefault();

            const oldIndex = Number(
                event.dataTransfer.getData("text/plain")
            );

            const newIndex = index;

            if (oldIndex === newIndex) {
                return;
            }

            const files = Array.from(selectedImages.files);

            const movedFile = files.splice(oldIndex, 1)[0];
            files.splice(newIndex, 0, movedFile);

            const newDataTransfer = new DataTransfer();

            files.forEach((file) => {
                newDataTransfer.items.add(file);
            });

            selectedImages = newDataTransfer;
            imageInput.files = selectedImages.files;

            renderImagePreviews();
        });

        imagePreviewContainer.appendChild(imageWrapper);
    });
}

// Видалення вибраної фотографії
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


document.addEventListener("DOMContentLoaded", () => {
    const createPostForm = document.querySelector("#createPostForm");

    createPostForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const formData = new FormData(createPostForm);

        const response = await fetch(createPostForm.action, {
            method: "POST",
            body: formData,
        });

        const data = await response.json();

        if (data.success) {
            window.location.reload();
        } else {
            console.log(data.errors);
        }
    });
});