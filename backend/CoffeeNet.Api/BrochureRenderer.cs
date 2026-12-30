using System.Globalization;
using PdfSharp.Drawing;
using PdfSharp.Fonts;
using PdfSharp.Pdf;

namespace CoffeeNet.Api;

public sealed class BundledFontResolver : IFontResolver
{
    public FontResolverInfo ResolveTypeface(string familyName, bool bold, bool italic) =>
        new(familyName == "NotoSerif" ? "NotoSerif-Regular" : bold ? "NotoSans-Bold" : "NotoSans-Regular");

    public byte[] GetFont(string faceName) => File.ReadAllBytes(Path.Combine(AppContext.BaseDirectory, "Fonts", faceName + ".ttf"));
}

public static class BrochureRenderer
{
    public static byte[] Render(Business business)
    {
        using var document = new PdfDocument();
        document.Info.Title = business.Name + " - Marketing brochure";
        document.Info.Author = business.Name!;
        var (inkHex, paperHex, accentHex) = business.Colour switch
        {
            "ocean" => ("#173e59", "#edf3f7", "#b8d5e6"),
            "clay" => ("#743d30", "#fbefe7", "#ecc6ad"),
            _ => ("#254639", "#edf1e8", "#c8d9af")
        };
        var ink = Brush(inkHex);
        var paper = Brush(paperHex);
        var accent = Brush(accentHex);
        var normal = new XFont("NotoSans", 11);
        var small = new XFont("NotoSans", 9);
        var label = new XFont("NotoSans", 9, XFontStyleEx.Bold);
        var title = new XFont(business.Style == "elegant" ? "NotoSerif" : "NotoSans", 36, business.Style == "bold" ? XFontStyleEx.Bold : XFontStyleEx.Regular);
        XGraphics? graphics = null;
        double y = 0;
        const double width = 499;
        NewPage();
        Text(business.Industry! + (string.IsNullOrEmpty(business.Location) ? "" : " / " + business.Location), label, 15);
        y += 18;
        Text(business.Style == "bold" ? business.Name!.ToUpperInvariant() : business.Name!, title, 47);
        y += 20;
        Text(business.Offer!, normal, 19);
        y += 24;
        Space(125);
        graphics!.DrawRoundedRectangle(accent, 48, y, width, 112, 30, 30);
        graphics.DrawString(StringInfo.GetNextTextElement(business.Name!), new XFont("NotoSerif", 70), ink, new XRect(48, y, width, 112), XStringFormats.Center);
        y += 145;
        if (business.ServiceLines.Length > 0)
        {
            Space(60);
            Text("WHAT WE OFFER", label, 16);
            y += 12;
            for (var i = 0; i < business.ServiceLines.Length; i++)
            {
                Text($"{i + 1:00}   {business.ServiceLines[i]}", normal, 19);
                y += 9;
            }
            y += 14;
        }
        Space(80);
        Text("GET IN TOUCH", label, 16);
        y += 10;
        Text(string.IsNullOrWhiteSpace(business.Contact) ? "Your business contact details will go here." : business.Contact, normal, 19);
        if (!string.IsNullOrWhiteSpace(business.Location)) Text(business.Location, normal, 19);
        graphics!.Dispose();
        using var stream = new MemoryStream();
        document.Save(stream, false);
        return stream.ToArray();

        void NewPage()
        {
            graphics?.Dispose();
            var page = document.AddPage();
            page.Size = PdfSharp.PageSize.A4;
            graphics = XGraphics.FromPdfPage(page);
            graphics.DrawRectangle(paper, 0, 0, page.Width.Point, page.Height.Point);
            graphics.DrawRectangle(ink, 0, 0, page.Width.Point, 12);
            graphics.DrawString("BUSINESS BROCHURE" + (document.PageCount > 1 ? " / CONTINUED" : ""), label, ink, new XPoint(48, 47));
            graphics.DrawLine(new XPen(ink.Color, .5), 48, 790, 547, 790);
            graphics.DrawString("Draft concept - check details before sharing", small, ink, new XPoint(48, 810));
            graphics.DrawString(document.PageCount.ToString(), small, ink, new XPoint(535, 810));
            y = 82;
        }
        void Space(double height) { if (y + height > 760) NewPage(); }
        void Text(string text, XFont font, double lineHeight)
        {
            foreach (var paragraph in text.Replace("\r", "").Split('\n'))
            {
                var elements = StringInfo.GetTextElementEnumerator(paragraph.Replace('\t', ' '));
                var line = "";
                while (elements.MoveNext())
                {
                    var element = elements.GetTextElement();
                    if (graphics!.MeasureString(line + element, font).Width > width && line.Length > 0)
                    {
                        var breakAt = line.LastIndexOf(' ');
                        if (breakAt > 0) { Draw(line[..breakAt]); line = line[(breakAt + 1)..]; }
                        else { Draw(line); line = ""; }
                    }
                    line += element;
                }
                Draw(line);
            }
            void Draw(string line)
            {
                Space(lineHeight);
                graphics!.DrawString(line, font, ink, new XRect(48, y, width, lineHeight), XStringFormats.TopLeft);
                y += lineHeight;
            }
        }
    }
    private static XSolidBrush Brush(string hex) => new(XColor.FromArgb(Convert.ToInt32(hex[1..], 16) | unchecked((int)0xff000000)));
}
