from django.http import JsonResponse
from django.shortcuts import render
from django.core.files.storage import default_storage
from router.pdfExtractor import pdf_extractor
from router.chunker import text_splitter
from router.embedder import gem_embedder
from router.database import vectorbase_upsert
from router.retriver import context_generator
from router.llm import generate_answer
import traceback

def home(request):
    return render(request, "index.html")


def uploaded(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST method required"}, status=405)

    try:
        if 'uploaded-file' not in request.FILES:
            return JsonResponse({"error": "No file uploaded"}, status=400)

        uploaded_file = request.FILES['uploaded-file']
        file_path = default_storage.save(
            uploaded_file.name,
            uploaded_file
        )
        full_path = default_storage.path(file_path)
        print("File saved at:", full_path)
        print("Document received:", uploaded_file.name)

        # extract text out of the document (PDF, Word, PPTX, Text, Markdown, etc.)
        text = pdf_extractor(full_path)

        if not text or not text.strip():
            return JsonResponse({
                "error": f"Could not extract readable text from '{uploaded_file.name}'. Please ensure the document contains extractable text.",
                "message": f"Could not extract readable text from '{uploaded_file.name}'."
            }, status=400)

        # chunk text into smaller units
        unit, metadatas = text_splitter(text, 500, 100)

        if not unit:
            return JsonResponse({
                "error": f"Document was too short to generate chunks for vector storage.",
                "message": f"Could not generate chunks for '{uploaded_file.name}'."
            }, status=400)

        # convert units into embeddings
        vectors = gem_embedder(unit)

        # upsert units, embeddings and metadata to pinecone
        doc_id = 1
        batch_size = 100
        vectorbase_upsert(unit, vectors, metadatas, doc_id, batch_size)

        return JsonResponse({
            "message": f"'{uploaded_file.name}' processed and indexed successfully ({len(unit)} chunks)!",
            "server says": f"{uploaded_file.name} uploaded successfully ",
            "filename": uploaded_file.name,
            "chunks": len(unit)
        })

    except Exception as e:
        traceback.print_exc()
        return JsonResponse({
            "error": str(e),
            "message": f"Error indexing document: {str(e)}"
        }, status=500)


def questions(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST method required"}, status=405)

    try:
        question = request.POST.get('question', '').strip()
        if not question:
            return JsonResponse({"error": "No question provided"}, status=400)

        print("Question received:", question)

        prompt = context_generator(question)
        print("******* LLM FEED ***************")
        print(prompt)

        answer = generate_answer(prompt)

        return JsonResponse({
            "answer": answer
        })


    except Exception as e:
        traceback.print_exc()
        return JsonResponse({
            "error": str(e),
            "answer": f"Error answering question: {str(e)}"
        }, status=500)

    print("**********here are the relevant chunks dictionary *********")
    relavant_chunks = {prompt : units}
    print(relavant_chunks)