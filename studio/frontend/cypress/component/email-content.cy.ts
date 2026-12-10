import EmailContent from "@framework/ui/components/ActivityTimeline/EmailContent.vue"

it("caps timeline emails at 500px by default", () => {
	cy.mount(EmailContent, { props: { content: "<p>Email</p>" } })
	cy.get("iframe").should("have.css", "max-height", "500px")
})

it("bubbles the image sources and selected index to the host", () => {
	const first = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
	const images = [first, first + "#second"]
	cy.mount(EmailContent, { props: { content: images.map((src) => `<img src="${src}">`).join("") } })
	cy.get<HTMLIFrameElement>("iframe").should(([frame]) => expect(frame.style.height).to.match(/px$/)).then(([frame]) => {
		const onPreview = cy.stub()
		frame.parentElement!.addEventListener("timeline:image-preview", onPreview)
		const image = frame.contentDocument!.images[1]
		image.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))
		expect(onPreview.firstCall.args[0].detail).to.deep.equal({ images, index: 1 })
	})
})
