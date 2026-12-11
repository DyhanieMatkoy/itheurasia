from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph


ROOT = Path(__file__).resolve().parent
IMAGES = ROOT / "guide-images"
OUTPUT = ROOT.parent / "outputs" / "ITHEurasia-guide.pdf"
W, H = A4
M = 42
CONTENT = W - 2 * M
INK = "#17241d"
PINE = "#153d30"
MUTED = "#4d5b50"
PAPER = "#f8f7f0"
RULE = "#cfd6cc"
LEAF = "#e5eddf"
WINDOWS_FONTS = Path("C:/Windows/Fonts")
pdfmetrics.registerFont(TTFont("Segoe", str(WINDOWS_FONTS / "segoeui.ttf")))
pdfmetrics.registerFont(TTFont("SegoeBold", str(WINDOWS_FONTS / "segoeuib.ttf")))
pdfmetrics.registerFontFamily("Segoe", normal="Segoe", bold="SegoeBold")

STYLES = {
    "body": ParagraphStyle("body", fontName="Segoe", fontSize=11.2, leading=15.5, textColor=colors.HexColor(INK)),
    "sub": ParagraphStyle("sub", fontName="Segoe", fontSize=12, leading=16.5, textColor=colors.HexColor(MUTED)),
    "caption": ParagraphStyle("caption", fontName="Segoe", fontSize=9.4, leading=13, textColor=colors.HexColor(MUTED)),
    "note": ParagraphStyle("note", fontName="Segoe", fontSize=10.6, leading=15, textColor=colors.HexColor(PINE)),
    "heading": ParagraphStyle("heading", fontName="SegoeBold", fontSize=15, leading=19, textColor=colors.HexColor(INK)),
}

OUTPUT.parent.mkdir(parents=True, exist_ok=True)
c = canvas.Canvas(str(OUTPUT), pagesize=A4, pageCompression=1)
c.setTitle("ITHEurasia. Руководство по ролям")
c.setSubject("Иллюстрированный гайд для фаундера, инвестора и администратора")
c.setAuthor("ITHEurasia")


def fill(hex_color):
    c.setFillColor(colors.HexColor(hex_color))


def rule(x, top, width, hex_color=RULE):
    c.setStrokeColor(colors.HexColor(hex_color))
    c.setLineWidth(0.65)
    c.line(x, H - top, x + width, H - top)


def rect(x, top, width, height, hex_color):
    fill(hex_color)
    c.rect(x, H - top - height, width, height, stroke=0, fill=1)


def label(value, x, top, size, font="Segoe", color=INK):
    fill(color)
    c.setFont(font, size)
    c.drawString(x, H - top - size, value)


def paragraph(value, x, top, width=CONTENT, style="body"):
    element = Paragraph(value, STYLES[style])
    _, height = element.wrap(width, H)
    element.drawOn(c, x, H - top - height)
    return top + height


def note(value, x, top, width=CONTENT):
    element = Paragraph(value, STYLES["note"])
    _, height = element.wrap(width - 24, H)
    rect(x, top, width, height + 24, LEAF)
    element.drawOn(c, x + 12, H - top - 12 - height)
    return top + height + 24


def steps(items, x, top, width=CONTENT):
    for index, item in enumerate(items, start=1):
        label(str(index), x, top, 11.2, "SegoeBold", PINE)
        top = paragraph(item, x + 22, top, width - 22) + 10
    return top


def figure(file, caption, x, top, width):
    pict = ImageReader(str(IMAGES / file))
    sx, sy = pict.getSize()
    height = width * sy / sx
    c.drawImage(pict, x, H - top - height, width, height, mask="auto")
    c.setStrokeColor(colors.HexColor(RULE))
    c.rect(x, H - top - height, width, height, stroke=1, fill=0)
    return paragraph(caption, x, top + height + 6, width, "caption")


def page(number, title, lead):
    rect(0, 0, W, H, PAPER)
    label("ITHEurasia", M, 29, 12, "SegoeBold", PINE)
    label("РУКОВОДСТВО ПО ПИЛОТУ", W - M - 149, 32, 8.5, "SegoeBold", MUTED)
    rule(M, 56, CONTENT, PINE)
    label(title, M, 70, 38, "SegoeBold")
    bottom = paragraph(lead, M, 119, style="sub")
    rule(M, H - 37, CONTENT)
    label("Скриншоты локальной версии · тестовые данные", M, H - 28, 8.5, color=MUTED)
    label(f"{number} / 3", W - M - 21, H - 28, 8.5, color=MUTED)
    return bottom + 15


pos = page(1, "Фаундер", "Передайте информацию о проекте оператору, затем проверьте опубликованную карточку.")
pos = paragraph('<link href="https://abitek.su:18443/itheurasia/projects" color="#153d30"><u>Каталог рабочего сайта</u></link> &nbsp;&nbsp;·&nbsp;&nbsp; <link href="http://127.0.0.1:3410/itheurasia/projects" color="#153d30"><u>Каталог локальной копии</u></link>', M, pos) + 14
pos = steps([
    "<b>Подготовьте название и описание.</b> Кратко укажите, что делает проект, для кого он и какой отклик нужен.",
    "<b>Передайте материалы оператору</b> по согласованному с ним каналу. Оператор создаст карточку в кабинете.",
    "<b>Откройте каталог и проверьте карточку.</b> Сверьте название и описание. Откройте карточку и скопируйте её адрес, чтобы поделиться ссылкой.",
], M, pos)
pos = figure("catalog.png", "В каталоге нажмите на строку проекта, чтобы открыть его карточку.", M, pos + 9, CONTENT) + 18
pos = note("Публикацией и исправлениями управляет оператор. В пилоте у фаундера нет отдельного кабинета или формы публикации. Карточки с меткой «Пример проекта» показывают формат каталога.", M, pos)
assert pos < H - 48, pos
c.showPage()


pos = page(2, "Инвестор", "Выберите проект и оставьте заявку, чтобы оператор связался с вами.")
right_width = 216
left_width = CONTENT - right_width - 24
right_x = M + left_width + 24
left_end = steps([
    "<b>Откройте карточку</b> из каталога или по ссылке, которой поделился фаундер.",
    "<b>Заполните заявку.</b> Укажите имя и контакт для ответа по email или телефону. Если уместно, добавьте вопрос или тему разговора.",
    "<b>Введите код приглашения</b>, полученный у организатора пилота. Отметьте согласие на ответ по указанному контакту и нажмите «Отправить заявку».",
    "<b>Сохраните номер заявки.</b> Он появится после сохранения в базе. Оператор использует оставленный контакт, чтобы ответить.",
], M, pos + 3, left_width)
right_end = figure("lead-form.png", "Форма на странице проекта.", right_x, pos, right_width)
left_end = figure("receipt.png", "Подтверждение и номер сохранённой заявки.", M, left_end + 14, left_width)
pos = note("Заявка открывает диалог с оператором. Платежи и сделки в пилот не входят.", M, max(left_end, right_end) + 20)
assert pos < H - 48, pos
c.showPage()


pos = page(3, "Администратор", "В пилоте эту роль выполняет оператор. Он обрабатывает заявки и управляет карточками.")
pos = paragraph('<link href="https://abitek.su:18443/itheurasia/operator" color="#153d30"><u>Рабочий кабинет</u></link> &nbsp;&nbsp;·&nbsp;&nbsp; <link href="http://127.0.0.1:3410/itheurasia/operator" color="#153d30"><u>Локальный кабинет</u></link> &nbsp;&nbsp;·&nbsp;&nbsp; Логин <b>operator</b>', M, pos) + 12
pos = paragraph("Пароль выдаёт администратор сервера. На рабочем сайте некоторые действия с формами кабинета могут вернуть 403. Сценарий ниже проверен в локальной копии.", M, pos, style="note") + 12
pos = paragraph("Обработка заявки", M, pos, style="heading") + 6
pos = steps([
    "Найдите запись по номеру заявки или названию проекта. Свяжитесь с участником по указанному контакту.",
    "После ответа нажмите «Отметить обработанной». Обработанную заявку можно удалить по правилам хранения вашей команды.",
], M, pos)
pos = figure("queue.png", "Запись в очереди. Контакт на скриншоте вымышленный.", M, pos + 2, CONTENT) + 16
pos = paragraph("Публикация карточки", M, pos, style="heading") + 7
pos = paragraph("В разделе «Каталог» введите название и описание и нажмите «Опубликовать проект». Проверьте карточку в публичном каталоге. В кабинете её можно скрыть и вернуть.", M, pos) + 9
pos = figure("publish.png", "Форма публикации доступна из кабинета оператора.", M, pos, CONTENT)
assert pos < H - 48, pos
c.showPage()
c.save()
