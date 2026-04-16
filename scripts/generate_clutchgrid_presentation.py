from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_AUTO_SHAPE_TYPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt


OUTPUT_PATH = Path("docs") / "Clutchgrid_Product_Overview.pptx"
SLIDE_WIDTH = Inches(13.333)
SLIDE_HEIGHT = Inches(7.5)


COLORS = {
    "bg": RGBColor(6, 10, 8),
    "bg_soft": RGBColor(10, 22, 16),
    "panel": RGBColor(12, 18, 15),
    "panel_alt": RGBColor(16, 26, 21),
    "accent": RGBColor(112, 255, 74),
    "accent_soft": RGBColor(33, 78, 45),
    "text": RGBColor(244, 252, 247),
    "muted": RGBColor(162, 176, 168),
    "line": RGBColor(43, 86, 58),
    "warning": RGBColor(255, 208, 86),
}


def build_presentation() -> Presentation:
    presentation = Presentation()
    presentation.slide_width = SLIDE_WIDTH
    presentation.slide_height = SLIDE_HEIGHT
    return presentation


def add_background(slide, title=None):
    bg = slide.shapes.add_shape(
        MSO_AUTO_SHAPE_TYPE.RECTANGLE, 0, 0, SLIDE_WIDTH, SLIDE_HEIGHT
    )
    bg.fill.solid()
    bg.fill.fore_color.rgb = COLORS["bg"]
    bg.line.fill.background()

    glow_top = slide.shapes.add_shape(
        MSO_AUTO_SHAPE_TYPE.OVAL, Inches(10.2), Inches(-0.7), Inches(4.1), Inches(2.9)
    )
    glow_top.fill.solid()
    glow_top.fill.fore_color.rgb = COLORS["accent"]
    glow_top.fill.transparency = 0.88
    glow_top.line.fill.background()

    glow_bottom = slide.shapes.add_shape(
        MSO_AUTO_SHAPE_TYPE.OVAL, Inches(-1.2), Inches(5.8), Inches(4.2), Inches(2.7)
    )
    glow_bottom.fill.solid()
    glow_bottom.fill.fore_color.rgb = COLORS["accent"]
    glow_bottom.fill.transparency = 0.92
    glow_bottom.line.fill.background()

    for idx in range(7):
        line = slide.shapes.add_shape(
            MSO_AUTO_SHAPE_TYPE.RECTANGLE,
            Inches(0.45 + idx * 1.75),
            Inches(0.78),
            Inches(0.012),
            Inches(6.0),
        )
        line.fill.solid()
        line.fill.fore_color.rgb = COLORS["line"]
        line.fill.transparency = 0.8
        line.line.fill.background()

    for idx in range(5):
        line = slide.shapes.add_shape(
            MSO_AUTO_SHAPE_TYPE.RECTANGLE,
            Inches(0.55),
            Inches(1.18 + idx * 1.2),
            Inches(12.0),
            Inches(0.012),
        )
        line.fill.solid()
        line.fill.fore_color.rgb = COLORS["line"]
        line.fill.transparency = 0.84
        line.line.fill.background()

    add_brand_lockup(slide)

    if title:
        add_footer_title(slide, title)


def add_brand_lockup(slide):
    icon = slide.shapes.add_shape(
        MSO_AUTO_SHAPE_TYPE.ROUNDED_RECTANGLE,
        Inches(0.5),
        Inches(0.32),
        Inches(0.46),
        Inches(0.46),
    )
    icon.fill.solid()
    icon.fill.fore_color.rgb = COLORS["accent"]
    icon.line.fill.background()

    text_box = slide.shapes.add_textbox(Inches(1.03), Inches(0.27), Inches(2.6), Inches(0.5))
    text_frame = text_box.text_frame
    text_frame.clear()
    paragraph = text_frame.paragraphs[0]
    run = paragraph.add_run()
    run.text = "CLUTCHGRID"
    run.font.name = "Aptos Display"
    run.font.size = Pt(24)
    run.font.bold = True
    run.font.color.rgb = COLORS["text"]


def add_footer_title(slide, title):
    footer = slide.shapes.add_textbox(Inches(10.3), Inches(0.36), Inches(2.5), Inches(0.32))
    paragraph = footer.text_frame.paragraphs[0]
    paragraph.alignment = PP_ALIGN.RIGHT
    run = paragraph.add_run()
    run.text = title.upper()
    run.font.name = "Aptos"
    run.font.size = Pt(9)
    run.font.bold = True
    run.font.color.rgb = COLORS["muted"]


def add_eyebrow(slide, text, left, top, width):
    box = slide.shapes.add_textbox(left, top, width, Inches(0.28))
    paragraph = box.text_frame.paragraphs[0]
    run = paragraph.add_run()
    run.text = text.upper()
    run.font.name = "Aptos"
    run.font.size = Pt(10)
    run.font.bold = True
    run.font.color.rgb = COLORS["accent"]


def add_title(slide, text, left, top, width, height, size=28):
    box = slide.shapes.add_textbox(left, top, width, height)
    frame = box.text_frame
    frame.word_wrap = True
    frame.vertical_anchor = MSO_ANCHOR.TOP
    paragraph = frame.paragraphs[0]
    run = paragraph.add_run()
    run.text = text
    run.font.name = "Aptos Display"
    run.font.size = Pt(size)
    run.font.bold = True
    run.font.color.rgb = COLORS["text"]


def add_body(slide, text, left, top, width, height, size=14, color="muted"):
    box = slide.shapes.add_textbox(left, top, width, height)
    frame = box.text_frame
    frame.word_wrap = True
    paragraph = frame.paragraphs[0]
    run = paragraph.add_run()
    run.text = text
    run.font.name = "Aptos"
    run.font.size = Pt(size)
    run.font.color.rgb = COLORS[color]


def add_panel(slide, left, top, width, height, title, body, accent=False, badge=None):
    panel = slide.shapes.add_shape(
        MSO_AUTO_SHAPE_TYPE.ROUNDED_RECTANGLE, left, top, width, height
    )
    panel.fill.solid()
    panel.fill.fore_color.rgb = COLORS["panel_alt" if accent else "panel"]
    panel.line.color.rgb = COLORS["accent" if accent else "line"]
    panel.line.width = Pt(1.2)

    if badge:
        badge_shape = slide.shapes.add_shape(
            MSO_AUTO_SHAPE_TYPE.ROUNDED_RECTANGLE,
            left + Inches(0.22),
            top + Inches(0.18),
            Inches(1.5),
            Inches(0.34),
        )
        badge_shape.fill.solid()
        badge_shape.fill.fore_color.rgb = COLORS["accent_soft"]
        badge_shape.line.fill.background()

        badge_box = slide.shapes.add_textbox(
            left + Inches(0.3), top + Inches(0.17), Inches(1.3), Inches(0.2)
        )
        badge_paragraph = badge_box.text_frame.paragraphs[0]
        badge_run = badge_paragraph.add_run()
        badge_run.text = badge.upper()
        badge_run.font.name = "Aptos"
        badge_run.font.size = Pt(8)
        badge_run.font.bold = True
        badge_run.font.color.rgb = COLORS["accent"]

    title_top = top + (Inches(0.58) if badge else Inches(0.26))
    add_title(slide, title, left + Inches(0.24), title_top, width - Inches(0.48), Inches(0.7), size=18)
    add_body(
        slide,
        body,
        left + Inches(0.24),
        title_top + Inches(0.52),
        width - Inches(0.48),
        height - Inches(0.82),
        size=11,
    )


def add_metric_chip(slide, left, top, width, title, value):
    chip = slide.shapes.add_shape(
        MSO_AUTO_SHAPE_TYPE.ROUNDED_RECTANGLE, left, top, width, Inches(0.96)
    )
    chip.fill.solid()
    chip.fill.fore_color.rgb = COLORS["panel"]
    chip.line.color.rgb = COLORS["line"]
    chip.line.width = Pt(1)

    add_body(slide, title, left + Inches(0.16), top + Inches(0.12), width - Inches(0.3), Inches(0.2), size=10)
    value_box = slide.shapes.add_textbox(left + Inches(0.16), top + Inches(0.34), width - Inches(0.3), Inches(0.4))
    paragraph = value_box.text_frame.paragraphs[0]
    run = paragraph.add_run()
    run.text = value
    run.font.name = "Aptos Display"
    run.font.size = Pt(22)
    run.font.bold = True
    run.font.color.rgb = COLORS["text"]


def add_bullet_list(slide, items, left, top, width, height, font_size=16):
    box = slide.shapes.add_textbox(left, top, width, height)
    frame = box.text_frame
    frame.word_wrap = True
    frame.clear()

    for idx, item in enumerate(items):
        paragraph = frame.paragraphs[0] if idx == 0 else frame.add_paragraph()
        paragraph.level = 0
        paragraph.bullet = True
        paragraph.space_after = Pt(10)
        run = paragraph.add_run()
        run.text = item
        run.font.name = "Aptos"
        run.font.size = Pt(font_size)
        run.font.color.rgb = COLORS["text"] if idx < 2 else COLORS["muted"]


def create_title_slide(presentation):
    slide = presentation.slides.add_slide(presentation.slide_layouts[6])
    add_background(slide, "Product overview")

    add_eyebrow(slide, "VALORANT improvement platform", Inches(0.62), Inches(1.1), Inches(4.4))
    add_title(
        slide,
        "Clutchgrid\nReview smarter, improve faster,\nwin with purpose.",
        Inches(0.62),
        Inches(1.42),
        Inches(6.4),
        Inches(2.6),
        size=28,
    )
    add_body(
        slide,
        "A post-match analytics and planning workspace for serious VALORANT players and amateur teams. Deterministic insights, weekly training plans, team workflows, and map-first preparation in one product.",
        Inches(0.62),
        Inches(3.98),
        Inches(6.0),
        Inches(1.4),
        size=15,
        color="muted",
    )

    add_metric_chip(slide, Inches(0.62), Inches(5.5), Inches(1.8), "Modules", "9")
    add_metric_chip(slide, Inches(2.6), Inches(5.5), Inches(2.35), "Analytics", "Deterministic")
    add_metric_chip(slide, Inches(5.15), Inches(5.5), Inches(2.25), "Use case", "Post-match")

    add_panel(
        slide,
        Inches(7.45),
        Inches(1.18),
        Inches(5.15),
        Inches(5.55),
        "What Clutchgrid solves",
        "Players do not need another tracker with passive stats. They need a system that turns match history into clear priorities, usable team decisions, and a repeatable improvement loop.\n\nClutchgrid connects review, planning, team formation, tournaments, VOD notes, and composition guidance inside one focused workspace.",
        accent=True,
        badge="Positioning",
    )


def create_problem_slide(presentation):
    slide = presentation.slides.add_slide(presentation.slide_layouts[6])
    add_background(slide, "Problem and market")

    add_eyebrow(slide, "Why now", Inches(0.62), Inches(1.0), Inches(2.0))
    add_title(slide, "The improvement stack is fragmented.", Inches(0.62), Inches(1.3), Inches(5.8), Inches(0.8), size=24)
    add_body(
        slide,
        "Clutchgrid brings data review, coaching logic, and squad workflows into one system so players can move from insight to action faster.",
        Inches(0.62),
        Inches(2.0),
        Inches(5.9),
        Inches(0.9),
        size=14,
    )

    add_panel(
        slide,
        Inches(0.62),
        Inches(2.8),
        Inches(3.7),
        Inches(3.8),
        "Current pain points",
        "Match tools show data but not training actions.\n\nTeam finding is noisy and unstructured.\n\nTournament and VOD workflows are scattered across Discord, Sheets, and shared drives.",
        badge="Problem",
    )
    add_panel(
        slide,
        Inches(4.55),
        Inches(2.8),
        Inches(3.95),
        Inches(3.8),
        "Clutchgrid response",
        "Keep everything post-match and planning-oriented.\n\nUse explainable, deterministic analytics instead of opaque coaching claims.\n\nTurn evidence into weekly steps, next-match focus, and team coordination workflows.",
        accent=True,
        badge="Solution",
    )
    add_panel(
        slide,
        Inches(8.75),
        Inches(2.8),
        Inches(3.85),
        Inches(3.8),
        "Target users",
        "Solo ranked improvers from Bronze to Diamond.\n\nDuo, trio, and amateur teams that need structure.\n\nCommunity organizers who want lightweight tournaments without heavyweight admin tooling.",
        badge="Audience",
    )


def create_workflow_slide(presentation):
    slide = presentation.slides.add_slide(presentation.slide_layouts[6])
    add_background(slide, "Product workflow")

    add_eyebrow(slide, "Core loop", Inches(0.62), Inches(0.96), Inches(2.4))
    add_title(slide, "One connected improvement workflow.", Inches(0.62), Inches(1.25), Inches(6.1), Inches(0.7), size=24)

    steps = [
        ("01", "Import recent matches", "Manual import and provider abstraction feed the workspace with traceable post-match data."),
        ("02", "Detect patterns", "Rules-first analytics find weak maps, weak agents, inconsistency, and recent-form drops."),
        ("03", "Generate the weekly plan", "Clutchgrid turns evidence, goals, and curated coaching knowledge into a structured plan."),
        ("04", "Execute with teammates", "Use team finder, VOD review, tournaments, and comp planning to act on the plan."),
    ]

    left = Inches(0.75)
    for index, (num, title, body) in enumerate(steps):
        x = left + Inches(index * 3.1)
        add_panel(slide, x, Inches(2.0), Inches(2.65), Inches(3.35), title, body, accent=index == 2, badge=num)
        if index < len(steps) - 1:
            connector = slide.shapes.add_shape(
                MSO_AUTO_SHAPE_TYPE.CHEVRON, x + Inches(2.72), Inches(3.35), Inches(0.42), Inches(0.42)
            )
            connector.fill.solid()
            connector.fill.fore_color.rgb = COLORS["accent"]
            connector.line.fill.background()

    add_body(
        slide,
        "The product is intentionally post-match and planning-first. No live assistance, no overlays, and no opponent scouting.",
        Inches(0.75),
        Inches(6.2),
        Inches(11.2),
        Inches(0.5),
        size=12,
    )


def create_weekly_plan_slide(presentation):
    slide = presentation.slides.add_slide(presentation.slide_layouts[6])
    add_background(slide, "Flagship feature")

    add_eyebrow(slide, "Signature experience", Inches(0.62), Inches(0.95), Inches(2.8))
    add_title(slide, "Weekly Plans are the product centerpiece.", Inches(0.62), Inches(1.25), Inches(6.5), Inches(0.8), size=24)
    add_body(
        slide,
        "This feature converts imported matches into a step-by-step training system with evidence, confidence labels, next-three-games focus, and end-of-week check-ins.",
        Inches(0.62),
        Inches(1.95),
        Inches(6.2),
        Inches(0.8),
        size=14,
    )

    add_panel(
        slide,
        Inches(0.62),
        Inches(2.75),
        Inches(3.8),
        Inches(3.9),
        "What the engine uses",
        "Imported match analytics\nPlayer profile context\nExplicit improvement goals\nCurated coaching knowledge with provenance\nPrior weekly check-in context",
        badge="Inputs",
    )
    add_panel(
        slide,
        Inches(4.65),
        Inches(2.75),
        Inches(3.8),
        Inches(3.9),
        "What the player gets",
        "Top patterns detected\nFive concrete weekly steps\nMap, agent, and queue notes\nNext 3 games focus\nEnd-of-week review checklist",
        accent=True,
        badge="Outputs",
    )
    add_panel(
        slide,
        Inches(8.68),
        Inches(2.75),
        Inches(3.95),
        Inches(3.9),
        "Why it stands out",
        "Deterministic first\nExplainable evidence per step\nStarter-mode fallback for low-data users\nVersioned snapshots instead of destructive overwrites",
        badge="Differentiation",
    )


def create_feature_ecosystem_slide(presentation):
    slide = presentation.slides.add_slide(presentation.slide_layouts[6])
    add_background(slide, "Feature ecosystem")

    add_eyebrow(slide, "Platform breadth", Inches(0.62), Inches(0.95), Inches(2.6))
    add_title(slide, "Beyond analytics: a full improvement workspace.", Inches(0.62), Inches(1.25), Inches(7.0), Inches(0.7), size=24)

    cards = [
        ("Match Dashboard", "Review the last 20 matches with filters, summaries, and high-signal scannability."),
        ("Deterministic Insights", "Explainable map, agent, consistency, and recent-form detection."),
        ("Team Finder", "Compatibility scoring, discovery filters, and connection workflows."),
        ("Tournament Workspace", "Admin-posted single-elimination brackets, eligibility, and match operations."),
        ("VOD Review", "Shared note timelines with tags, timestamps, and collaborator access."),
        ("Comp Planner", "Curated map-based compositions, alternates, warnings, and role coverage guidance."),
    ]

    positions = [
        (Inches(0.62), Inches(2.1)),
        (Inches(4.36), Inches(2.1)),
        (Inches(8.1), Inches(2.1)),
        (Inches(0.62), Inches(4.28)),
        (Inches(4.36), Inches(4.28)),
        (Inches(8.1), Inches(4.28)),
    ]

    for (title, body), (left, top) in zip(cards, positions):
        add_panel(slide, left, top, Inches(3.42), Inches(1.8), title, body)


def create_architecture_slide(presentation):
    slide = presentation.slides.add_slide(presentation.slide_layouts[6])
    add_background(slide, "Architecture")

    add_eyebrow(slide, "Production-minded stack", Inches(0.62), Inches(0.95), Inches(3.0))
    add_title(slide, "Typed, modular, and explainable by design.", Inches(0.62), Inches(1.25), Inches(6.9), Inches(0.7), size=24)

    add_panel(
        slide,
        Inches(0.62),
        Inches(2.15),
        Inches(3.2),
        Inches(4.1),
        "Frontend",
        "Next.js 15\nReact 19\nTypeScript\nTailwind CSS\nFramer Motion for premium landing motion",
        badge="UI",
    )
    add_panel(
        slide,
        Inches(4.08),
        Inches(2.15),
        Inches(3.2),
        Inches(4.1),
        "Backend and data",
        "Next.js App Router with server actions\nPrisma ORM\nPostgreSQL\nZod validation\nStructured logging and analytics hooks",
        accent=True,
        badge="Services",
    )
    add_panel(
        slide,
        Inches(7.55),
        Inches(2.15),
        Inches(5.08),
        Inches(4.1),
        "Engineering guardrails",
        "Riot integration is abstracted behind provider interfaces.\n\nRecommendations stay deterministic-first and evidence-backed.\n\nAll product logic remains post-match or planning-oriented to preserve competitive integrity boundaries.",
        badge="Trust",
    )


def create_readiness_slide(presentation):
    slide = presentation.slides.add_slide(presentation.slide_layouts[6])
    add_background(slide, "Launch readiness")

    add_eyebrow(slide, "Beta status", Inches(0.62), Inches(0.95), Inches(2.4))
    add_title(slide, "Ready for controlled beta feedback.", Inches(0.62), Inches(1.25), Inches(6.4), Inches(0.7), size=24)
    add_body(
        slide,
        "Clutchgrid already includes validation, protected flows, seed data, test coverage, and a QA case sheet for systematic product review.",
        Inches(0.62),
        Inches(1.95),
        Inches(6.2),
        Inches(0.7),
        size=14,
    )

    add_panel(
        slide,
        Inches(0.62),
        Inches(2.65),
        Inches(3.7),
        Inches(3.9),
        "Quality and operations",
        "58-case QA sheet\nFocused unit and service tests\nStructured logs\nEnvironment validation\nSeeded demo fixtures",
        badge="QA",
    )
    add_panel(
        slide,
        Inches(4.55),
        Inches(2.65),
        Inches(3.8),
        Inches(3.9),
        "Immediate next steps",
        "Pilot with real players\nMeasure weekly plan usefulness\nRefine personalization safely\nAdd comparison views between plan versions",
        accent=True,
        badge="Next",
    )
    add_panel(
        slide,
        Inches(8.58),
        Inches(2.65),
        Inches(4.05),
        Inches(3.9),
        "Closing message",
        "Clutchgrid is not just a stat viewer. It is an improvement operating system that helps players review smarter, improve faster, and win with purpose.",
        badge="Positioning",
    )


def save_presentation():
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    presentation = build_presentation()

    create_title_slide(presentation)
    create_problem_slide(presentation)
    create_workflow_slide(presentation)
    create_weekly_plan_slide(presentation)
    create_feature_ecosystem_slide(presentation)
    create_architecture_slide(presentation)
    create_readiness_slide(presentation)

    presentation.save(str(OUTPUT_PATH))


if __name__ == "__main__":
    save_presentation()
    print(f"Created presentation at {OUTPUT_PATH}")
