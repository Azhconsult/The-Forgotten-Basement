extends RefCounted

const LETTERS = "абвгдеёжзийклмнопрстуфхцчшщъыьэюя"
const MESSAGES = {
	"test":"Приём. Связь есть.",
	"border":"Стой. Карантин.",
	"mill":"Сбой. Стоп.",
	"gate":"Нет связи.",
	"patrol":"Рубеж закрыт."
}

static func encode(line:String) -> String:
	var blocks=PackedStringArray()
	for ch in line.to_lower():
		var n=LETTERS.find(ch)+1
		blocks.append(String.num_int64(n,2).lpad(6,"0") if n else ("/" if ch==" " else ch))
	return " ".join(blocks)

static func receive(id:String,wear:int) -> String:
	var line=MESSAGES[id]
	return "Приём  ·  "+line+"   /   Ответ недоступен" if wear & 1 else encode(line)
