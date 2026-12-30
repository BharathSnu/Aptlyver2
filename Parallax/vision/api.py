from flask import Flask, request, jsonify
from flask_cors import CORS

from interview_score import calculate_score

app = Flask(__name__)

CORS(
    app,
    resources={
        r"/*": {
            "origins": "*"
        }
    }
)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "message": "Vision API is running"
    })


@app.route("/analyze", methods=["POST"])
def analyze():
    try:
        data = request.get_json(silent=True) or {}

        vision = data.get("vision", {})
        emotion = data.get("emotion", {})
        audio = data.get("audio", {})

        report = calculate_score(
            vision=vision,
            emotion=emotion,
            audio=audio
        )

        return jsonify({
            "success": True,
            "report": report
        })

    except Exception as e:
        print("Analysis error:", str(e))

        return jsonify({
            "success": False,
            "error": str(e)
        }), 500


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )