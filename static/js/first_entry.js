const usernameInput = document.querySelector("#username")

usernameInput.addEventListener("input", function () {
    if (this.value && !this.value.startsWith("@")) {
        this.value = "@" + this.value
    }
})

const detailUserFormElement = document.querySelector("#detailUserModel")
const modalBG = document.querySelector("#firstEntryModalBG")

sendingForm(detailUserFormElement, (data) => {
    if (data.success) {
        modalBG.remove()
    } else {
        console.log(data.errors)
    }
})