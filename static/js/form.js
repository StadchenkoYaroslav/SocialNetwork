let isSending = false

function sendingForm(form, resultFunc){
    form.addEventListener('submit', async function (event){
        console.log("SUBMIT WORKS")
        event.preventDefault()
        if(isSending == false){
            const formData = new FormData(form)
            isSending = true 
            const response = await fetch(form.getAttribute("action"), {
                method: "POST",
                headers: {
                    "X-Requested-With": "XMLHttpRequest",
                    "X-CSRFToken": form.querySelector("input[name='csrfmiddlewaretoken']").value
                },
                body: formData
            })
            const data = await response.json()
            resultFunc(data)
            isSending = false
        }
    } )
}
