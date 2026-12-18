const listSectionButtons = document.querySelectorAll('.open-section-button')
const friendsHome = document.querySelector("#friendsHome")
const friendsSection = document.querySelector("#friendsSection")
const friendsSectionTitle = document.querySelector("#friendsSectionTitle")
const friendsSectionList = document.querySelector('#friendsSectionList')
const friendsLoadLine = document.querySelector('#friendsLoadLine')
const content = document.querySelector(".content")

let currentSection = ''
let currentPage = 1
let isLoading = false
let hasNext = false

const titles = {
    requests: "Запити",
    recommendations: "Рекомендації",
    friends: "Друзі",
}

async function loadUsers() {
    isLoading = true

    const response = await fetch(`/friends/get/?page=${currentPage}&section=${currentSection}`, {
        headers: {"X-Requested-With": "XMLHttpRequest"}
    })

    const data = await response.json()
    hasNext = data.has_next

    if (data.success) {
        friendsSectionList.insertAdjacentHTML("beforeend", data.html)
        bindFriendForms(friendsSectionList)
    }

    isLoading = false

    if (isLineVisible() && hasNext) {
        currentPage += 1
        await loadUsers()
    }
}

function isLineVisible() {
    const rectLine = friendsLoadLine.getBoundingClientRect()
    const documentBottom = content ? content.getBoundingClientRect().bottom : window.innerHeight

    return rectLine.top <= documentBottom + 150
}

async function openSection(section) {
    currentSection = section
    currentPage = 1
    hasNext = false

    friendsHome.style.display = 'none'
    friendsSection.style.display = "block"
    friendsSectionTitle.textContent = titles[section]
    friendsSectionList.innerHTML = ""

    await loadUsers()
}

listSectionButtons.forEach((button) => {
    button.addEventListener('click', async () => {
        await openSection(button.dataset.sectionLink)
    })
})


const homeButton = document.querySelector("#friendsBackHome")
const backSectionButton = document.querySelector("#friendsBackHomeSection")

const navButtons = document.querySelectorAll("nav.card button")

function setActiveNav(section) {
    navButtons.forEach((button) => {
        button.classList.remove("active")

        if (
            section === "home" && button.classList.contains("home-link") ||
            button.dataset.sectionLink === section
        ) {
            button.classList.add("active")
        }
    })
}

function showFriendsHome() {
    friendsSection.style.display = "none"
    friendsHome.style.display = "flex"

    setActiveNav("home")
}

// Возврат из полного просмотра
backSectionButton.addEventListener("click", showFriendsHome)

// Кнопка "Головна" в боковой панели
homeButton.addEventListener("click", showFriendsHome)

// Переключение разделов
navButtons.forEach((button) => {
    button.addEventListener("click", () => {
        if (button.dataset.sectionLink) {
            setActiveNav(button.dataset.sectionLink)
        }
    })
})

// Активный пункт при открытии полного раздела
listSectionButtons.forEach((button) => {
    button.addEventListener("click", () => {
        setActiveNav(button.dataset.sectionLink)
    })
})
