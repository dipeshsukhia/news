import Col from "react-bootstrap/Col";
import Card from "react-bootstrap/Card";
import Badge from "react-bootstrap/Badge";
import noImage from "../../assets/no-image.png";
import Button from "react-bootstrap/Button";
import type { NewsArticle } from "../../types/news";

const Article = ({ article }: { article: NewsArticle }) => {
  let { title, description, urlToImage, url, author, publishedAt, source } =
    article;
  return (
    <Col md={6} sm={12} lg={6} xl={4}>
      <Card className="article-card">
        <div className="d-flex justify-content-end position-absolute end-0">
          <Badge bg="danger" pill>
            {source?.name || "Unknown"}
          </Badge>
        </div>
        <Card.Img
          variant="top"
          loading="lazy"
          alt={source?.name || "News image"}
          src={urlToImage ? urlToImage : noImage}
        />
        <Card.Body>
          <Card.Title>{title ? title : ""}</Card.Title>
          <Card.Text>{description ? description : ""}</Card.Text>
          <Card.Text as="div" className="article-meta">
            <div>
              <b>Author :</b> {author ? author : "Anonymous"}
            </div>
            <div>
              <b>Date :</b> {new Date(publishedAt).toUTCString()}
            </div>
          </Card.Text>
          <Button href={url || undefined} target="_blank" variant="dark" size="sm">
            Read More &#8594;
          </Button>
        </Card.Body>
      </Card>
    </Col>
  );
};

export default Article;
